/**
 * One vendor on a free port of 127.0.0.1, with a webhook receiver that records inside the sender, a clock the spec moves
 * and no real delays. Nothing is written to disk. This file holds builders only: the spec compiles the testing module
 * over `simulationProviders` and hands it to `createSimulationHarness`.
 *
 * ```ts
 * const moduleRef = await Test.createTestingModule({ providers: simulationProviders(MY_VENDOR) }).compile()
 * const sim = await createSimulationHarness(moduleRef, MY_VENDOR)
 * const answer = await sim.call("GET", "/things", { headers: { authorization: `Bearer ${sim.settings.values.token}` } })
 * const { deliveryIds } = await sim.act("transfers", { amount: 1000 })
 * sim.received[0] // { method, path, headers, rawBody, body } of the webhook
 * await sim.close()
 * ```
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
import {
    ControlActionService,
    ControlSetupService,
    ControlViewService,
    SIMULATION_OPTIONS,
    SIMULATION_SERVICES,
    SimulationStoreService,
    VendorOriginsService,
    WebhookSenderService,
    type SimulationVendor,
    type SimulationVendorView,
} from "@modules/platform/simulation"
import { simulationOptions } from "./simulation.builder"

type LogPage = Awaited<ReturnType<ControlViewService["lines"]>>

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

/** One vendor running for one spec. */
export interface SimulationHarness {
    /** `http://127.0.0.1:<port>` of the vendor. */
    readonly origin: string
    readonly webhookUrl: string
    readonly clock: FakeClock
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
    /** Stops the ports and drops queued work. */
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
    ...SIMULATION_SERVICES,
]

/** Starts the vendor of a module compiled over `simulationProviders`; `close` it in the same test. */
export const createSimulationHarness = async (
    moduleRef: INestApplicationContext,
    vendor: SimulationVendor,
): Promise<SimulationHarness> => {
    await moduleRef.init()
    const clock = moduleRef.get<FakeClock>(CLOCK)
    const sender = moduleRef.get<ReceivingSender>(RAW_SENDER)
    const setup = moduleRef.get(ControlSetupService)
    const actions = moduleRef.get(ControlActionService)
    const view = moduleRef.get(ControlViewService)
    const store = moduleRef.get(SimulationStoreService)
    const webhooks = moduleRef.get(WebhookSenderService)
    const origin = moduleRef.get(VendorOriginsService).of(vendor.id)
    const { received, answer } = sender
    const webhookUrl = `${RECEIVER_ORIGIN}/webhook`
    await setup.app(vendor.id, { webhookUrl })

    return {
        origin,
        webhookUrl,
        clock,
        received,
        get settings() {
            return store.vendor(vendor.id).settings
        },
        get state() {
            return store.vendor(vendor.id).state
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
            const result = await actions.run(vendor.id, name, input)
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
            await setup.mode(vendor.id, { mode, ...change })
        },
        async configure(values) {
            await setup.app(vendor.id, { values })
        },
        view: () => view.vendor(vendor.id),
        log: async () => (await view.lines({ limit: 2000 })).entries,
        async close() {
            await webhooks.settled()
            await moduleRef.close()
        },
    }
}
