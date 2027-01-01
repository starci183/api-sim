import { Injectable } from "@nestjs/common"
import { partOfConnection, personalWork, shopOfConnection } from "./connection.policy"
import type { ControlCaller } from "./control-access.contracts"
import { ControlAccessService } from "./control-access.service"
import { SAMPLE_PICTURE, type ShopReport, type SimulationShop } from "@modules/platform/simulation-vendor"
import { SEED_PROFILES } from "./profile.policy"
import { pictureIdIn, readShopPicture, SHOP_PICTURE_ID, type ShopPicture } from "./shop-picture.policy"
import { ShopPicturesService } from "./shop-picture.service"
import { accountVendors } from "./shop-places.policy"
import { SAMPLE_SHOP } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { simulationInputError } from "./simulation-input.mapper"
import type { Done } from "./simulation-runtime.contracts"
import { VendorRegistryService } from "./vendor-registry.service"
import { problem, type WorldProblem } from "./world-problem.policy"
import { readWorld, type ReadWorld, type WorldRead } from "./world-read.policy"
import { WORLD_LIMITS } from "./world-limits.policy"
import { joinedReport, writeWorld, type PictureName, type WrittenShop } from "./world-write.policy"
import type { WorldFile } from "./world.contracts"

const PROBLEMS_SHOWN = 100
const PROBLEMS_SAID = 10

/** One shop of a file, for the question before it is loaded. */
export interface WorldShopSummary {
    /** The id. */
    readonly id: string
    /** The name. */
    readonly name: string
    /** True when a shop with this id is here already, so its keys stay. */
    readonly isKnown: boolean
}

/** What a file holds, or what is wrong with it. */
export interface WorldCheck {
    /** True when the file can be loaded. */
    readonly ok: boolean
    /** Every mistake, at most a hundred; empty when there is none. */
    readonly problems: ReadonlyArray<WorldProblem>
    /** What the file calls itself. */
    readonly name: string
    /** Its shops. */
    readonly shops: ReadonlyArray<WorldShopSummary>
    /** How many people it has. */
    readonly people: number
    /** How many posts, over all shops. */
    readonly posts: number
    /** How many conversations, over all shops. */
    readonly conversations: number
    /** How many reviews, over all shops. */
    readonly reviews: number
    /** How many transfers, over all shops. */
    readonly transactions: number
    /** Whether it brings keys along. */
    readonly hasKeys: boolean
}

const refused = (problems: ReadonlyArray<WorldProblem>): WorldCheck => ({
    ok: false,
    problems: problems.slice(0, PROBLEMS_SHOWN),
    name: "",
    shops: [],
    people: 0,
    posts: 0,
    conversations: 0,
    reviews: 0,
    transactions: 0,
    hasKeys: false,
})

/** The mistakes in one sentence each, for a caller that reads only the message. */
const sentenceOf = (problems: ReadonlyArray<WorldProblem>): string => {
    const said = problems.slice(0, PROBLEMS_SAID).map(({ at, message }) => `${at === "" ? "file" : at}: ${message}`)
    const left = problems.length - said.length
    return ["The file was not loaded.", ...said, ...(left > 0 ? [`And ${left} more.`] : [])].join(" ")
}

const urlOf = ({ type, bytes }: ShopPicture): string => `data:${type};base64,${bytes.toString("base64")}`

@Injectable()
/** The whole world in one file: read, checked before anything changes, put in place, and written from what there is. */
export class ControlWorldService {
    constructor(
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly pictures: ShopPicturesService,
        private readonly clock: SimulatedClockService,
        private readonly log: SimulationLogService,
        private readonly access: ControlAccessService,
    ) {}

    /** What the file holds and every mistake of it; nothing changes. */
    check(value: unknown): Promise<WorldCheck> {
        const read = this.read(value)
        return Promise.resolve(read.ok ? this.summary(read.read) : refused(read.problems))
    }

    /** Puts the world of a file in place of this one, or refuses it whole; what belongs to persons stays. `isCheck` only tells what would happen. */
    async load(value: unknown, isCheck?: boolean): Promise<WorldCheck> {
        if (isCheck) return this.check(value)
        const read = this.read(value)
        if (!read.ok) throw simulationInputError(sentenceOf(read.problems))
        const { world, given, secrets, pictures } = read.read
        const summary = this.summary(read.read)
        await Promise.all(pictures.map(({ id, picture }) => this.pictures.keep(picture, id)))
        await this.replace(() => this.store.replace(this.store.storedWorld(world), given, secrets), "/_sim/world", {
            name: world.name,
        })
        return summary
    }

    /** Forgets the loaded world and every shop but the built-in one, which keeps its keys, and those of persons. */
    async sample(): Promise<Done> {
        const world = { profiles: [...SEED_PROFILES], shops: [SAMPLE_SHOP], world: null }
        await this.replace(() => this.store.replace(world), "/_sim/world/sample", {})
        return { status: "ok" }
    }

    /**
     * The world of the caller as it stands, as a file that loads again: nothing of another person's goes into it. Keys and
     * webhook addresses only when they are asked for.
     */
    async file(caller: ControlCaller, hasKeys?: boolean): Promise<WorldFile> {
        const held = this.store.shops().filter((shop) => this.access.isHeldBy(shop, caller))
        const shops = held.map((shop): WrittenShop => {
            const report = this.reportOf(shop)
            return hasKeys ? { shop, report, keys: this.keysOf(shop) } : { shop, report }
        })
        const urls = await this.urlsOf(shops)
        const names = new Map([...urls.keys()].map((picture, index) => [picture, `picture-${index + 1}`]))
        const nameOf: PictureName = (picture) => (picture === null ? undefined : names.get(pictureIdIn(picture)))
        return writeWorld({
            name: this.store.world()?.name ?? "",
            people: this.store.profiles().filter((person) => this.access.isHeldBy(person, caller)),
            shops,
            vendors: accountVendors(this.registry.all()),
            pictures: Object.fromEntries([...urls].map(([picture, url]) => [names.get(picture) ?? "", url])),
            nameOf,
            now: this.clock.realNow(),
        })
    }

    private read(value: unknown): WorldRead {
        const vendors = this.registry.all()
        const read = readWorld(value, this.clock.realNow(), vendors, () => this.pictures.newId())
        if (!read.ok) return read
        const problems = [...this.takenIds(read.read), ...this.takenKeys(read.read)]
        return problems.length > 0 ? { ok: false, problems } : read
    }

    /** A shop of the file whose id is that of a person's shop, which a file does not replace. */
    private takenIds({ world }: ReadWorld): Array<WorldProblem> {
        const own = new Set(this.store.personalShops().map(({ id }) => id))
        return world.shops.flatMap(({ shop }, index) =>
            own.has(shop.id) ? [problem(`shops[${index}].id`, "shop-taken", { value: shop.id })] : [],
        )
    }

    /** A key of the file that a shop which stays, one of the file or of a person, has at another connection. */
    private takenKeys({ world, given }: ReadWorld): Array<WorldProblem> {
        const stays = [...world.shops.map(({ shop }) => shop), ...this.store.personalShops()]
        const ids = new Set(stays.map(({ id }) => id))
        return this.registry.all().flatMap((vendor) => {
            const kept = this.store.connections(vendor.id).filter((key) => ids.has(shopOfConnection(key)))
            const names = vendor.settings.filter((field) => field.identity === true).map((field) => field.key)
            return Object.entries(given[vendor.id] ?? {}).flatMap(([connection, { values }]) =>
                names
                    .filter((name) => {
                        const value = values[name]
                        if (value === undefined || value === "") return false
                        return kept.some(
                            (key) =>
                                key !== connection &&
                                given[vendor.id]?.[key]?.values[name] === undefined &&
                                this.store.vendor(vendor.id, key).settings.values[name] === value,
                        )
                    })
                    .map((name) => problem(`keys ${vendor.id} ${name}`, "key-taken")),
            )
        })
    }

    private async replace(putInPlace: () => void, target: string, said: object): Promise<void> {
        this.clock.dropOthers(personalWork(this.registry.all(), this.store.personalShops()))
        this.clock.reset()
        putInPlace()
        this.log.clear()
        this.log.control("", "POST", target, said)
        await this.pictures.prune((id) => this.store.mentions(id))
    }

    private summary({ world, given, secrets }: ReadWorld): WorldCheck {
        const known = new Set(this.store.shops().map(({ id }) => id))
        const count = (list: "posts" | "conversations" | "reviews" | "transactions"): number =>
            world.shops.reduce((sum, { content }) => sum + (content[list] ?? []).length, 0)
        return {
            ok: true,
            problems: [],
            name: world.name,
            shops: world.shops.map(({ shop }) => ({ id: shop.id, name: shop.name, isKnown: known.has(shop.id) })),
            people: world.people.length,
            posts: count("posts"),
            conversations: count("conversations"),
            reviews: count("reviews"),
            transactions: count("transactions"),
            hasKeys: [...Object.values(given), ...Object.values(secrets)].some((held) => Object.keys(held).length > 0),
        }
    }

    private reportOf(shop: SimulationShop): ShopReport {
        return joinedReport(
            this.registry.all().flatMap((vendor) =>
                this.store
                    .connections(vendor.id)
                    .filter((key) => shopOfConnection(key) === shop.id)
                    .flatMap((key) => vendor.tell?.(this.store.vendor(vendor.id, key).state, shop) ?? []),
            ),
        )
    }

    private keysOf(shop: SimulationShop): NonNullable<WrittenShop["keys"]> {
        return this.registry.all().flatMap((vendor) =>
            this.store
                .connections(vendor.id)
                .filter((key) => shopOfConnection(key) === shop.id)
                .map((key) => {
                    const { webhookUrl, values } = this.store.vendor(vendor.id, key).settings
                    const part = partOfConnection(key)
                    const account = shop.bankAccounts.find((each) => each.connection === part)
                    return {
                        vendor: vendor.id,
                        ...(vendor.parts && account ? { account: account.id } : {}),
                        ...(vendor.webhook ? { webhookUrl } : {}),
                        values: { ...values },
                    }
                }),
        )
    }

    /** Every picture the shops show or tell of, as a `data:` URL; one the file cannot hold is the sample picture. */
    private async urlsOf(shops: ReadonlyArray<WrittenShop>): Promise<ReadonlyMap<string, string>> {
        const shown = shops.flatMap(({ shop, report }) => [
            ...Object.values(shop.places).flatMap(({ logo, cover }) => [logo, cover]),
            ...(report.posts ?? []).map(({ picture }) => picture),
            ...(report.conversations ?? []).flatMap(({ messages }) => messages.map(({ picture }) => picture)),
        ])
        const named = shown.flatMap((picture) => (picture === null ? [] : [pictureIdIn(picture)]))
        const wanted = [...new Set(named)].slice(0, WORLD_LIMITS.pictures)
        const read = await Promise.all(wanted.map(async (picture) => [picture, await this.urlOf(picture)] as const))
        return new Map(read)
    }

    private async urlOf(picture: string): Promise<string> {
        if (SHOP_PICTURE_ID.test(picture)) {
            const kept = await this.pictures.find(picture)
            if (kept) return urlOf(kept)
        }
        const told = readShopPicture(picture)
        return told.ok ? urlOf(told.picture) : `data:${SAMPLE_PICTURE.type};base64,${SAMPLE_PICTURE.content}`
    }
}
