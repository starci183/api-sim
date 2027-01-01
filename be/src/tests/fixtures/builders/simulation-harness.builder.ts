/**
 * One vendor on a free port of 127.0.0.1, with a webhook receiver that records inside the sender, a clock the spec moves
 * and no real delays. Nothing is written to disk. This file holds builders only: the spec compiles the testing module
 * over `simulationProviders` and hands it to `createSimulationHarness`.
 *
 * ```ts
 * afterEach(stopSimulations)
 * const moduleRef = await Test.createTestingModule({ providers: simulationProviders(MY_VENDOR) }).compile()
 * const sim = await createSimulationHarness(moduleRef, MY_VENDOR)
 * const answer = await sim.call("GET", "/things", { headers: { authorization: `Bearer ${sim.settings.values.token}` } })
 * const { deliveryIds } = await sim.act("transfers", { amount: 1000 })
 * sim.received[0] // { method, path, headers, rawBody, body } of the webhook
 * ```
 *
 * The spec says `afterEach(stopSimulations)`, which closes the ports also when a test threw; `sim.close()` closes them earlier.
 *
 * const other = await sim.openShop({ name: "Second" }) // the same harness, for another shop with keys of its own
 *
 * `call` and `act` answer only after the webhooks they caused were sent. `reply` sets what the receiver answers from then
 * on (200 `{"success": true}` at first); `forward` moves the simulated clock and runs the retries and `after` work that
 * became due; signatures carry `sim.clock`, the "real" time, which only the spec advances.
 */
import type { INestApplicationContext, Provider } from "@nestjs/common"
import { FakeClock, mock } from "@starci/jest-preset"
import { CLOCK } from "@modules/platform/clock"
import { NodeHttpListener, UndiciRawSender, HTTP_LISTENER, RAW_SENDER, type RawSender } from "@modules/platform/http"
import { IDS, SystemIds } from "@modules/platform/ids"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, SystemTimerService } from "@modules/platform/retry"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import {
    ControlActionService,
    ControlSetupService,
    ControlShopService,
    ControlViewService,
    SIMULATION_OPTIONS,
    SIMULATION_SERVICES,
    SimulationStoreService,
    VendorOriginsService,
    WebhookSenderService,
    type SimulationVendorView,
} from "@modules/platform/simulation"
import { OPERATOR, simulationOptions } from "./simulation.builder"

type LogPage = Awaited<ReturnType<ControlViewService["lines"]>>

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>

type ShopInput = Parameters<ControlShopService["create"]>[0]

type ModeChange = Parameters<ControlSetupService["mode"]>[1]

const HOST = "127.0.0.1"

/** Where the recording receiver pretends to listen (the discard port): nothing is ever sent there. */
const RECEIVER_ORIGIN = `http://${HOST}:9`

const START = "2026-01-15T03:00:00.000Z"

type RawRequest = Parameters<RawSender["send"]>[0]

/** One webhook as the receiver got it. */
export interface ReceivedWebhook {
    readonly method: string
    readonly path: string
    readonly headers: Readonly<Record<string, string>>
    readonly rawBody: Buffer
    readonly body: string
    /** How long the sender was to wait for the answer. */
    readonly timeoutMs: number
}

/** What a call to the vendor port carries; give one of `body`, `json` and `form`. */
export interface HarnessRequest {
    readonly headers?: Readonly<Record<string, string>>
    readonly query?: Readonly<Record<string, string>>
    readonly body?: string | Buffer
    readonly json?: unknown
    readonly form?: Readonly<Record<string, string>>
}

/** What a call to the vendor port answered. */
export interface HarnessAnswer {
    readonly status: number
    readonly headers: Readonly<Record<string, string>>
    readonly text: string
    /** The body read as JSON, or undefined when it is none. */
    readonly json: unknown
}

/** One shop at one vendor, running for one spec. */
export interface SimulationHarness {
    /** The id of the shop. */
    readonly shop: string
    /** `http://127.0.0.1:<port>` of the vendor. */
    readonly origin: string
    readonly webhookUrl: string
    readonly clock: FakeClock
    /** Every webhook of every shop; `path` tells whose address it went to. */
    readonly received: Array<ReceivedWebhook>
    /** The app settings, the generated keys among them. */
    readonly settings: ReturnType<SimulationStoreService["vendor"]>["settings"]
    /** The vendor's own data. */
    readonly state: ReturnType<SimulationStoreService["vendor"]>["state"]
    /** Calls the vendor port; a redirect is returned, not followed. */
    call(
        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
        path: string,
        init?: HarnessRequest,
    ): Promise<HarnessAnswer>
    /** Runs an action of the vendor, as `POST /_sim/<vendor>/<name>` does. */
    act(name: string, input: unknown): ReturnType<ControlActionService["run"]>
    /** Sets what the webhook receiver answers. */
    reply(status: number, body?: string): void
    /** Moves the simulated clock and waits for what became due. */
    forward(ms: number): Promise<void>
    /** Sets the mode, as the control API does. */
    setMode(mode: ModeChange["mode"], change?: Omit<ModeChange, "mode">): Promise<void>
    /** Changes settings values. */
    configure(values: Readonly<Record<string, string>>): Promise<void>
    /** What the screens read, deliveries among it. */
    view(): Promise<SimulationVendorView>
    /** The log, masked. */
    log(): Promise<LogPage["entries"]>
    /** Adds a second shop, whose webhooks go to an address of its own, and answers the same harness for it. */
    openShop(input: ShopInput): Promise<SimulationHarness>
    /** The harness of another connection of this shop, reached by a bank account. */
    openAccount(account: string): Promise<SimulationHarness>
    /** Stops the ports and drops queued work, before the end of the test does. */
    close(): Promise<void>
}

/** A JSON body or a form, with the content type it goes with. */
interface EncodedBody {
    readonly type?: string
    readonly bytes?: Buffer
}

/** Extra setup of the providers. */
export interface HarnessOptions {
    /** The time the clock starts at. */
    readonly now?: string
    /** Every vendor the engine runs, when more than the one given. */
    readonly vendors?: ReadonlyArray<SimulationVendor>
}

const bodyOf = (init: HarnessRequest): EncodedBody => {
    if (init.json !== undefined) return { type: "application/json", bytes: Buffer.from(JSON.stringify(init.json)) }
    if (init.form !== undefined)
        return {
            type: "application/x-www-form-urlencoded",
            bytes: Buffer.from(new URLSearchParams(init.form).toString()),
        }
    return init.body === undefined ? {} : { bytes: Buffer.from(init.body) }
}

/** The JSON a text holds, or undefined. */
const parsed = async (text: string): Promise<unknown> => {
    const [read] = await Promise.allSettled([new Response(text).json()])
    const value: unknown = read.status === "fulfilled" ? read.value : undefined
    return value
}

/**
 * The sender of a spec: a call to the receiver is kept and answered here with what `reply` last set; every other call
 * goes over the wire as it would.
 */
export class ReceivingSender implements RawSender {
    /** The webhooks that reached the receiver, oldest first. */
    readonly received: Array<ReceivedWebhook> = []
    /** What the receiver answers. */
    readonly answer = { status: 200, body: '{"success": true}' }
    private readonly wire = new UndiciRawSender()

    /** Every address of the host name. */
    resolve(hostname: string): Promise<Array<string>> {
        return this.wire.resolve(hostname)
    }

    /** Keeps a webhook for the receiver, or sends any other call. */
    send(request: RawRequest): ReturnType<RawSender["send"]> {
        const url = new URL(request.url)
        if (url.origin !== RECEIVER_ORIGIN) return this.wire.send(request)
        const rawBody = request.body ?? Buffer.alloc(0)
        this.received.push({
            method: request.method,
            path: `${url.pathname}${url.search}`,
            headers: Object.fromEntries(
                Object.entries(request.headers).map(([name, value]) => [name.toLowerCase(), value]),
            ),
            rawBody,
            body: rawBody.toString("utf8"),
            timeoutMs: request.timeoutMs,
        })
        return Promise.resolve({
            status: this.answer.status,
            headers: { "content-type": "application/json" },
            body: this.answer.body,
        })
    }
}

/** The engine with one vendor, built from its services, with a clock the spec moves. */
export const simulationProviders = (vendor: SimulationVendor, options: HarnessOptions = {}): Array<Provider> => [
    {
        provide: SIMULATION_OPTIONS,
        useFactory: () => simulationOptions({ vendors: [...(options.vendors ?? [vendor])] }),
    },
    { provide: CLOCK, useFactory: () => new FakeClock(options.now ?? START) },
    { provide: LOGGER, useFactory: () => mock<Logger>() },
    { provide: IDS, useClass: SystemIds },
    { provide: TIMER, useClass: SystemTimerService },
    { provide: HTTP_LISTENER, useClass: NodeHttpListener },
    { provide: RAW_SENDER, useClass: ReceivingSender },
    { provide: SIM_ACTIVITY, useFactory: () => mock<SimActivityService>() },
    ...SIMULATION_SERVICES,
]

/** The modules of this spec file whose ports are open. */
const running = new Set<INestApplicationContext>()

const stopModule = async (moduleRef: INestApplicationContext): Promise<void> => {
    if (!running.delete(moduleRef)) return
    await moduleRef.get(WebhookSenderService).settled()
    await moduleRef.close()
}

/** Starts a module compiled over `simulationProviders`, ports included. `stopSimulations` stops it. */
export const startModule = async (moduleRef: INestApplicationContext): Promise<void> => {
    running.add(moduleRef)
    await moduleRef.init()
}

/**
 * Stops whatever the test left running. Every spec with a harness says `afterEach(stopSimulations)`: an open port keeps jest
 * alive for ever, and a failed expectation skips a `sim.close()` that stands after it.
 */
export const stopSimulations = async (): Promise<void> => {
    await Promise.all([...running].map((moduleRef) => stopModule(moduleRef)))
}

/** The harness of one connection of a running vendor. */
const harnessOf = async (
    moduleRef: INestApplicationContext,
    vendor: SimulationVendor,
    choice: ConnectionChoice = {},
): Promise<SimulationHarness> => {
    const clock = moduleRef.get<FakeClock>(CLOCK)
    const sender = moduleRef.get<ReceivingSender>(RAW_SENDER)
    const setup = moduleRef.get(ControlSetupService)
    const actions = moduleRef.get(ControlActionService)
    const view = moduleRef.get(ControlViewService)
    const store = moduleRef.get(SimulationStoreService)
    const webhooks = moduleRef.get(WebhookSenderService)
    const shop = store.shop(choice.shop).id
    const connection = store.connection(vendor.id, choice)
    const origin = moduleRef.get(VendorOriginsService).of(vendor.id)
    const { received, answer } = sender
    const own = [choice.shop, choice.account].filter((part) => part !== undefined)
    const webhookUrl = [`${RECEIVER_ORIGIN}/webhook`, ...own].join("/")
    if (vendor.webhook) await setup.app(vendor.id, { webhookUrl }, choice)

    return {
        shop,
        origin,
        webhookUrl,
        clock,
        received,
        get settings() {
            return store.vendor(vendor.id, connection).settings
        },
        get state() {
            return store.vendor(vendor.id, connection).state
        },
        async call(method, path, init = {}) {
            const url = new URL(path, origin)
            for (const [name, value] of Object.entries(init.query ?? {})) url.searchParams.append(name, value)
            const { type, bytes } = bodyOf(init)
            const response = await sender.send({
                url: url.toString(),
                method,
                headers: { ...(type ? { "content-type": type } : {}), ...init.headers },
                ...(bytes ? { body: bytes } : {}),
                timeoutMs: 5000,
                address: HOST,
            })
            await webhooks.settled()
            const json = await parsed(response.body)
            return { status: response.status, headers: response.headers, text: response.body, json }
        },
        async act(name, input) {
            const result = await actions.run(vendor.id, name, input, choice)
            await webhooks.settled()
            return result
        },
        reply(status, body = "") {
            Object.assign(answer, { status, body })
        },
        async forward(ms) {
            await setup.move({ forwardMs: ms })
            await webhooks.settled()
        },
        async setMode(mode, change = {}) {
            await setup.mode(vendor.id, { mode, ...change }, choice)
        },
        async configure(values) {
            await setup.app(vendor.id, { values }, choice)
        },
        view: () => view.vendor(vendor.id, choice),
        log: async () => (await view.lines({ limit: 2000, shop })).entries,
        async openShop(input) {
            const made = await moduleRef.get(ControlShopService).create(input, OPERATOR)
            return harnessOf(moduleRef, vendor, { shop: made.id })
        },
        openAccount: (account) => harnessOf(moduleRef, vendor, { shop, account }),
        close: () => stopModule(moduleRef),
    }
}

/** Starts the vendor of a module compiled over `simulationProviders`. */
export const createSimulationHarness = async (
    moduleRef: INestApplicationContext,
    vendor: SimulationVendor,
): Promise<SimulationHarness> => {
    await startModule(moduleRef)
    return harnessOf(moduleRef, vendor)
}
