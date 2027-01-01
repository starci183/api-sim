/**
 * Plays demo stories in a spec, against an app that answers, one that answers 500, or none. Time is a queue: a pause of the
 * story, a retry of a vendor and the wait for an answer are each due at an instant, and the clock jumps from one to the next.
 *
 * ```ts
 * const moduleRef = await Test.createTestingModule({ providers: storyProviders([MY_VENDOR], [MY_SCENARIOS]) }).compile()
 * const story = await openStory(moduleRef, [MY_VENDOR])
 * story.connect((body, at) => at("mine")?.call("POST", "/reply", { json: { to: body.sender } }))
 * const run = await story.play("mine-order")
 * run.steps // what came of each step
 * await story.heard() // the bodies of the webhooks the app got, in their order
 * await story.close()
 * ```
 */
import type { INestApplicationContext, Provider } from "@nestjs/common"
import type { FakeClock } from "@starci/jest-preset"
import {
    createSimulationHarness,
    ReceivingSender,
    simulationProviders,
    type ReceivedWebhook,
    type SimulationHarness,
} from "./simulation-harness.builder"
import {
    SCENARIOS,
    ScenariosModule,
    type ScenarioBook,
    type ScenarioRunView,
    type ScenarioStart,
    type ScenariosService,
} from "@modules/domain/scenarios"
import { CLOCK } from "@modules/platform/clock"
import { RAW_SENDER, type RawSender } from "@modules/platform/http"
import { eachInOrder, isRecord } from "@modules/platform/primitives"
import { TIMER, type CancelTimer, type Timer } from "@modules/platform/retry"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { ControlSetupService, WebhookSenderService } from "@modules/platform/simulation"

type RawRequest = Parameters<RawSender["send"]>[0]

/** Finds the harness of a vendor by its id; undefined for one the stage was not opened with. */
export type StoryPlace = (vendor: string) => SimulationHarness | undefined

/** The JSON object of a webhook. */
export type HeardBody = Readonly<Record<string, unknown>>

/** What the app does once it took a webhook, by its JSON body. */
export type StoryApp = (body: HeardBody, at: StoryPlace) => Promise<unknown>

const heardBody = async ({ body }: ReceivedWebhook): Promise<HeardBody> => {
    const text = await new Response(body).text()
    // A vendor may also send XML, which an app of these stories does not read.
    const read: unknown = text.startsWith("{") ? await new Response(text).json() : null
    return isRecord(read) ? read : {}
}

/** Lets everything that is ready run. */
const breath = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

/** One piece of work that waits for its instant. */
interface DueWork {
    readonly at: number
    readonly run: () => void
}

/** The timer of a story: nothing passes until `next`, which jumps to the earliest work and does it. */
class StoryTimer implements Timer {
    private waiting: Array<DueWork> = []

    constructor(private readonly clock: FakeClock) {}

    /** Queues work behind what is due at the same instant. */
    schedule(callback: () => void, delayMs: number): CancelTimer {
        const work: DueWork = { at: this.clock.now().getTime() + delayMs, run: callback }
        this.waiting = [...this.waiting, work].sort((one, other) => one.at - other.at)
        return () => {
            this.waiting = this.waiting.filter((each) => each !== work)
        }
    }

    /** Does the earliest work at its instant. */
    next(): void {
        const [work, ...rest] = this.waiting
        if (!work) return
        this.waiting = rest
        this.clock.set(work.at)
        work.run()
    }
}

/** A receiver behind which an app works: it takes the webhook first, and acts on it afterwards. */
class AppSender extends ReceivingSender {
    /** What the app does with a webhook it took. */
    act: ((webhook: ReceivedWebhook) => Promise<unknown>) | null = null
    private working: Array<Promise<unknown>> = []

    /** Sends as the harness does, and lets the app act on what it answered 200 to. */
    override async send(request: RawRequest): ReturnType<RawSender["send"]> {
        const before = this.received.length
        const response = await super.send(request)
        const webhook = this.received.at(before)
        if (webhook && this.act && this.answer.status === 200) this.working.push(this.act(webhook))
        return response
    }

    /** Answers once the app has done all it began; true when there was something. */
    async done(): Promise<boolean> {
        const { working } = this
        this.working = []
        await Promise.all(working)
        return working.length > 0
    }
}

/** One stage for the stories of some vendors. */
export interface StoryStage {
    /** The bodies of the webhooks the app got, in their order. */
    heard(): Promise<ReadonlyArray<HeardBody>>
    /** The harness of a vendor. */
    readonly at: StoryPlace
    /** Puts an app behind the webhooks of every vendor. */
    connect(app: StoryApp): void
    /** Lets the app answer 500 to every webhook. */
    breakApp(): void
    /** Lets it answer 200 again. */
    mendApp(): void
    /** Takes the webhook address away at every vendor, as before an app is connected. */
    disconnect(): Promise<void>
    /** Plays a story to its end; `during` is called whenever the app and the vendors are quiet. */
    play(
        scenario: string,
        asked?: Omit<ScenarioStart, "scenario">,
        during?: (run: ScenarioRunView) => unknown,
    ): Promise<ScenarioRunView>
    /** Stops the ports. */
    close(): Promise<void>
}

/** The engine with these vendors and the stories over it, on a clock that jumps. */
export const storyProviders = (
    vendors: ReadonlyArray<SimulationVendor>,
    books: ReadonlyArray<ScenarioBook>,
): Array<Provider> => [
    ...vendors.slice(0, 1).flatMap((vendor) => simulationProviders(vendor, { vendors })),
    ...(ScenariosModule.register({ books }).providers ?? []),
    { provide: TIMER, useFactory: (clock: FakeClock) => new StoryTimer(clock), inject: [CLOCK] },
    { provide: RAW_SENDER, useClass: AppSender },
]

/** Opens the stage of a module compiled over `storyProviders`; `close` it in the same test. */
export const openStory = async (
    moduleRef: INestApplicationContext,
    vendors: ReadonlyArray<SimulationVendor>,
): Promise<StoryStage> => {
    const timer = moduleRef.get<StoryTimer>(TIMER)
    const sender = moduleRef.get<AppSender>(RAW_SENDER)
    const webhooks = moduleRef.get(WebhookSenderService)
    const setup = moduleRef.get(ControlSetupService)
    const scenarios = moduleRef.get<ScenariosService>(SCENARIOS)
    const places = new Map<string, SimulationHarness>()
    await eachInOrder(vendors, async (vendor) => {
        places.set(vendor.id, await createSimulationHarness(moduleRef, vendor))
    })

    const at: StoryPlace = (vendor) => places.get(vendor)
    /** Until neither the vendors nor the app have anything under way. */
    const quiet = async (): Promise<void> => {
        await breath()
        await webhooks.settled()
        if (await sender.done()) await quiet()
    }
    const toItsEnd = async (id: string, during: (run: ScenarioRunView) => unknown): Promise<ScenarioRunView> => {
        await quiet()
        const run = await scenarios.run(id, () => true)
        if (run.stage !== "playing") return run
        // An app that polls calls the vendor here; time stands still until it is done.
        await during(run)
        timer.next()
        return toItsEnd(id, during)
    }

    return {
        heard: () => Promise.all(sender.received.map((webhook) => heardBody(webhook))),
        at,
        connect(app) {
            sender.act = async (webhook) => app(await heardBody(webhook), at)
        },
        breakApp() {
            Object.assign(sender.answer, { status: 500, body: "" })
        },
        mendApp() {
            Object.assign(sender.answer, { status: 200, body: '{"success": true}' })
        },
        async disconnect() {
            await eachInOrder(vendors, async ({ id }) => {
                await setup.app(id, { webhookUrl: "" })
            })
        },
        async play(scenario, asked = {}, during = () => undefined) {
            const { id } = await scenarios.start({ scenario, ...asked })
            return toItsEnd(id, during)
        },
        async close() {
            await quiet()
            await moduleRef.close()
        },
    }
}
