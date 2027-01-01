import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { InjectIds, type Ids } from "@modules/platform/ids"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { lineFrames } from "./activity-frame.policy"
import { isFailedLine, targetSearchOf } from "./log-filter.policy"
import { shopOfConnection } from "./connection.policy"
import { findSecrets, hideHeaders, hideText, maskHeaders, maskText } from "./masking.policy"
import type { SimulationHeaders } from "@modules/platform/simulation-vendor"
import type { SimulationLogEntry } from "./simulation-view.contracts"
import type { ResetChoice } from "./simulation-runtime.contracts"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"

const CAPACITY = 2000
const BODY_LIMIT = 20_000
const REMEMBERED = 500
const DEFAULT_LIMIT = 100
/** Under which the secrets of calls that fit no shop are remembered; no account has this id. */
const NOBODYS = "nobody"
/** The target of the line of a new shop, which says nothing of its use. */
const SHOPS_DOOR = "/_sim/shops"
const TEXT_TYPE = /json|text|urlencoded|xml|javascript|multipart|^$/i

/** A line before it is numbered and masked; bodies are still bytes. */
export interface LogDraft extends Omit<SimulationLogEntry, "id" | "sequence" | "at" | "requestBody" | "responseBody"> {
    /** The request body as received, not yet masked. */
    readonly requestBody: string | Buffer
    /** The answer body as sent or received, not yet masked. */
    readonly responseBody: string | Buffer
}

/** Which lines to read. */
export interface LogQuery {
    /** Only the line of this id. */
    readonly id?: string
    /** Only lines of this vendor. */
    readonly vendor?: string
    /** Only lines of this shop; `after`, `before` and the answer then count the lines of that shop. */
    readonly shop?: string
    /** Only lines of this kind. */
    readonly kind?: SimulationLogEntry["kind"]
    /** Only lines after this sequence, oldest first; without it the newest lines. */
    readonly after?: number
    /** Only lines before this sequence; with the first line of a page it reads the older ones. */
    readonly before?: number
    /** Only lines whose target holds these words, taken literally; case and accents do not count. */
    readonly q?: string
    /** True for only the failed lines. */
    readonly failed?: boolean
    /** The most lines to answer; 100 when absent. */
    readonly limit?: number
}

/** A line as it is kept: numbered over everything, and once more among the lines of its shop. */
interface KeptLine {
    readonly line: SimulationLogEntry
    readonly inShop: number
}

/** The lines, the sequence to ask after next time, and which run of the API counts them. */
export interface LogPage {
    /** An opaque text, new at each start of the API: the log is in memory, so another run counts its sequences from 1 again. */
    readonly run: string
    /** The matching lines, the oldest first. */
    readonly entries: ReadonlyArray<SimulationLogEntry>
    /** The sequence to send as `after` on the next read with the same `shop`. */
    readonly last: number
}

const textOf = (body: string | Buffer, headers: SimulationHeaders): string => {
    if (typeof body === "string") return body
    return TEXT_TYPE.test(headers["content-type"] ?? "") ? body.toString("utf8") : `[${body.length} bytes]`
}

/** The shops whose secrets are masked together. */
interface Kin {
    /** The person they belong to; empty for those that are no person's. */
    readonly owner: string
    /** True for a line that is of no shop, or of one that is gone. */
    readonly isNobodys: boolean
    /** Their ids. */
    readonly shops: ReadonlySet<string>
}

/** Adds these to what is remembered under a key, the newest staying, and answers all of it. */
const remember = (memory: Map<string, Set<string>>, key: string, values: ReadonlyArray<string>): Array<string> => {
    const known = memory.get(key) ?? new Set<string>()
    for (const value of values) {
        known.delete(value)
        known.add(value)
    }
    for (const old of [...known].slice(0, Math.max(0, known.size - REMEMBERED))) known.delete(old)
    if (known.size > 0) memory.set(key, known)
    return [...known]
}

@Injectable()
/** The last lines of what happened. Every secret is masked here, so no caller can forget to. */
export class SimulationLogService {
    private readonly run: string
    private lines: Array<KeptLine> = []
    /** How many lines each shop has had. */
    private readonly counts = new Map<string, number>()
    /** The secrets of earlier exchanges, by whose shops they stood in. */
    private readonly seen = new Map<string, Set<string>>()
    /** The secrets people typed in by whose shops have them, those of before among them: an app may still send an old one. */
    private readonly hidden = new Map<string, Set<string>>()
    private sequence = 0

    constructor(
        @InjectClock() private readonly clock: Clock,
        private readonly store: SimulationStoreService,
        private readonly registry: VendorRegistryService,
        @InjectIds() private readonly ids: Ids,
        @InjectSimActivity() private readonly activity: SimActivityService,
    ) {
        this.run = ids.next()
    }

    /** Adds one line and tells those who follow the simulator. */
    add(draft: LogDraft): void {
        const kin = this.kinOf(draft.shop)
        const hidden = this.hiddenNow(kin)
        const requestBody = hideText(textOf(draft.requestBody, draft.requestHeaders), hidden)
        const responseBody = hideText(textOf(draft.responseBody, draft.responseHeaders), hidden)
        const requestHeaders = hideHeaders(draft.requestHeaders, hidden)
        const responseHeaders = hideHeaders(draft.responseHeaders, hidden)
        const target = hideText(draft.target, hidden)
        const signedText = draft.signedText === null ? null : hideText(draft.signedText, hidden)
        const secrets = this.secretsOf(
            kin,
            [requestHeaders, responseHeaders],
            [target, requestBody, responseBody, signedText ?? ""],
        )
        const clean = (text: string): string => maskText(text, secrets).slice(0, BODY_LIMIT)
        this.sequence += 1
        const inShop = (this.counts.get(draft.shop) ?? 0) + 1
        this.counts.set(draft.shop, inShop)
        const line: SimulationLogEntry = {
            ...draft,
            id: this.ids.next(),
            sequence: this.sequence,
            at: this.clock.now().toISOString(),
            target: clean(target),
            requestHeaders: maskHeaders(requestHeaders, secrets),
            requestBody: clean(requestBody),
            responseHeaders: maskHeaders(responseHeaders, secrets),
            responseBody: clean(responseBody),
            signedText: signedText === null ? null : clean(signedText),
            ...(draft.note === undefined ? {} : { note: clean(hideText(draft.note, hidden)) }),
        }
        this.lines.push({ line, inShop })
        if (this.lines.length > CAPACITY) this.dropOldest()
        if (draft.target !== SHOPS_DOOR) this.store.markUsed(draft.shop)
        // A control target is the simulator's own path: read unmasked, for a short secret may stand in any word of it.
        const told = draft.kind === "control" ? { ...line, target: draft.target } : line
        for (const frame of lineFrames(told)) this.activity.publish(frame)
    }

    /** Drops the oldest line of the shop that has the most, so one busy shop does not push out what the others read. */
    private dropOldest(): void {
        const kept = new Map<string, number>()
        for (const { line } of this.lines) kept.set(line.shop, (kept.get(line.shop) ?? 0) + 1)
        const most = Math.max(...kept.values())
        const index = this.lines.findIndex(({ line }) => kept.get(line.shop) === most)
        this.lines.splice(index, 1)
    }

    /** Adds the line of one change made through the control API or a screen; `shop` is empty for one that concerns all. */
    control(vendor: string, method: string, target: string, input: unknown, shop = ""): void {
        this.add({
            vendor,
            shop,
            kind: "control",
            method,
            target,
            status: 200,
            durationMs: 0,
            mode: "normal",
            requestHeaders: {},
            requestBody: JSON.stringify(input) ?? "",
            responseHeaders: {},
            responseBody: "",
            signedText: null,
            deliveryId: null,
            failure: null,
        })
    }

    /**
     * Drops the lines of one vendor, of one shop, of both together, or every line but those of persons' own shops. The
     * sequences go on, so a reader's `after` still holds.
     */
    clear({ vendor, shop }: ResetChoice = {}): void {
        const isAll = vendor === undefined && shop === undefined
        const own = new Set(isAll ? this.store.personalShops().map(({ id }) => id) : [])
        this.lines = this.lines.filter(
            ({ line }) =>
                own.has(line.shop) ||
                (vendor !== undefined && line.vendor !== vendor) ||
                (shop !== undefined && line.shop !== shop),
        )
    }

    /** A text of one shop with its known secrets masked, for what is shown outside the log. */
    mask(text: string, shop: string): string {
        const kin = this.kinOf(shop)
        const bare = hideText(text, this.hiddenNow(kin))
        return maskText(bare, this.secretsOf(kin, [], [bare]))
    }

    /** The lines a reader asks for. One who asks for a shop gets the numbers of that shop's lines alone, without gaps that tell of others. */
    read(query: LogQuery): LogPage {
        const { shop } = query
        const newest = shop === undefined ? this.sequence : (this.counts.get(shop) ?? 0)
        const lines = this.lines
            .filter(({ line }) => shop === undefined || line.shop === shop)
            .map(({ line, inShop }) => (shop === undefined ? line : { ...line, sequence: inShop }))
        const isFound = targetSearchOf(query.q ?? "")
        const end = Math.min(newest, (query.before ?? Number.MAX_SAFE_INTEGER) - 1)
        const matching = lines.filter(
            (line) =>
                (query.id === undefined || line.id === query.id) &&
                (query.vendor === undefined || line.vendor === query.vendor) &&
                (query.kind === undefined || line.kind === query.kind) &&
                (query.failed !== true || isFailedLine(line)) &&
                line.sequence > (query.after ?? 0) &&
                line.sequence <= end &&
                isFound(line),
        )
        const limit = query.limit ?? DEFAULT_LIMIT
        const entries = query.after === undefined ? matching.slice(-limit) : matching.slice(0, limit)
        const cut = query.after !== undefined && matching.length > entries.length
        return { run: this.run, entries, last: cut ? (entries.at(-1)?.sequence ?? end) : end }
    }

    /**
     * The shops whose secrets are masked in a line: those of one person, or those that are no person's. A line never gets
     * those of another person, for it would change by what they typed and tell what they have.
     */
    private kinOf(shop: string): Kin {
        const shops = this.store.shops()
        const found = shops.find(({ id }) => id === shop)
        const ownerId = found?.ownerId
        const ids = shops.filter((each) => each.ownerId === ownerId).map(({ id }) => id)
        return { owner: ownerId ?? "", isNobodys: found === undefined, shops: new Set(ids) }
    }

    /** The secrets of the accounts of these shops, now and before. */
    private hiddenNow({ owner, shops }: Kin): Array<string> {
        return remember(this.hidden, owner, this.store.secretValues([...shops]))
    }

    /** The secrets of the settings of these shops at every vendor, those of this exchange, and those seen before. */
    private secretsOf(
        { owner, isNobodys, shops }: Kin,
        headers: ReadonlyArray<SimulationHeaders>,
        texts: ReadonlyArray<string>,
    ): Array<string> {
        const vendors = this.registry.all()
        const everything = [...texts, ...headers.flatMap((list) => Object.values(list))]
        const unnamed = vendors.flatMap((vendor) => everything.flatMap((text) => vendor.secretsIn?.(text) ?? []))
        // A call that fits no shop may come from anybody, so what it holds is remembered for such calls alone.
        const seen = remember(this.seen, isNobodys ? NOBODYS : owner, [...findSecrets(headers, texts), ...unnamed])
        const configured = vendors.flatMap((vendor) => {
            const secrets = vendor.settings.filter((field) => field.kind === "secret")
            const keys = this.store.connections(vendor.id).filter((key) => shops.has(shopOfConnection(key)))
            return keys.flatMap((key) => {
                const { values } = this.store.vendor(vendor.id, key).settings
                return secrets.map((field) => values[field.key] ?? "")
            })
        })
        return [...seen, ...configured]
    }
}
