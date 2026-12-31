import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { isDomainError } from "@modules/platform/errors"
import { InjectTimer, type Timer } from "@modules/platform/retry"
import {
    InjectControlActionService,
    InjectControlSetupService,
    type ControlActionService,
    type ControlSetupService,
    type SimulationStoreService,
} from "@modules/platform/simulation"
import { InjectScenarioBooks, InjectSimulationData } from "./scenario-books.decorators"
import {
    deliveryJudgement,
    doneStep,
    missedStep,
    unconnectedStep,
    type ScenarioJudgement,
} from "./scenario-outcome.policy"
import { tradeOf } from "./scenario-trade.policy"
import { vendorOfStep } from "./scenario-view.mapper"
import type {
    KeptRun,
    Scenario,
    ScenarioBook,
    ScenarioDeed,
    ScenarioMoment,
    ScenarioOutcome,
    ScenarioPayment,
    ScenarioStep,
} from "./scenarios.contracts"

/** How long a person takes to write or tap before it is done, at speed 1. */
const HAND_MS = 1200
/** How long a customer takes for a transfer at speed 1: they open the app of the bank, fill it in, check it and confirm. */
const TRANSFER_MS = 4200
/** How often the data is looked at while the app is waited for. */
const LOOK_MS = 100
/** How long an answer is still waited for when the app did not take the message it would answer. */
const UNHEARD_MS = 3000

/** Tells a step that waits for a call of the app. */
interface ExpectsCall {
    readonly expect: "call"
}

/** Tells a step that watches the webhooks. */
interface ExpectsDelivery {
    readonly expect: "delivery"
}

type VendorRecord = ReturnType<SimulationStoreService["vendor"]>

type CallStep = Extract<ScenarioStep, ExpectsCall>

type DeliveryStep = Extract<ScenarioStep, ExpectsDelivery>

@Injectable()
/** Plays single steps of a story, through the actions a person at the screen has. */
export class ScenarioPlayerService {
    constructor(
        @InjectScenarioBooks() private readonly books: ReadonlyArray<ScenarioBook>,
        @InjectControlActionService() private readonly actions: ControlActionService,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
        @InjectSimulationData() private readonly data: SimulationStoreService,
        @InjectTimer() private readonly timer: Timer,
        @InjectClock() private readonly clock: Clock,
    ) {}

    /** The transfer a step is, as it would be made now; null for a step that is none. */
    payment(run: KeptRun, scenario: Scenario, step: ScenarioStep): ScenarioPayment | null {
        if (!("do" in step) || step.payment === undefined) return null
        return step.payment(this.moment(run, vendorOfStep(scenario, step)))
    }

    /** Plays one step and says what came of it. A refusal of the vendor is an outcome; anything else that fails is thrown. */
    async step(run: KeptRun, scenario: Scenario, step: ScenarioStep): Promise<ScenarioOutcome> {
        const vendor = vendorOfStep(scenario, step)
        if ("wait" in step) {
            // A pause with words asks the viewer to do something, who is not three times as fast.
            const delayMs = step.title === undefined ? Math.round(step.wait / run.speed) : step.wait
            await this.pause(run, delayMs)
            return doneStep(delayMs)
        }
        if ("do" in step) return this.deed(run, vendor, step, step.payment === undefined ? HAND_MS : TRANSFER_MS)
        return step.expect === "call" ? this.call(run, vendor, step) : this.delivery(run, vendor, step)
    }

    /** Does `work` under the settings the story needs at a vendor, and puts back those of before. */
    async under(scenario: Scenario, run: KeptRun, work: () => Promise<void>): Promise<void> {
        // An answer is told from what stood there before by simulated time.
        run.since = (await this.setup.time()).now
        const { shop } = run
        const { conditions } = scenario
        if (!conditions) {
            await work()
            return
        }
        const vendor = conditions.at ?? scenario.vendor
        const { retrySpeed, settings } = this.record(vendor, shop)
        const changed = Object.keys(conditions.values ?? {})
        const before = Object.fromEntries(changed.map((key) => [key, settings.values[key] ?? ""]))
        await this.settle(vendor, shop, conditions.retrySpeed ?? retrySpeed, conditions.values ?? {})
        try {
            await work()
        } finally {
            await this.settle(vendor, shop, retrySpeed, before)
        }
    }

    private async settle(
        vendor: string,
        shop: string,
        retrySpeed: VendorRecord["retrySpeed"],
        values: Readonly<Record<string, string>>,
    ): Promise<void> {
        if (this.record(vendor, shop).retrySpeed !== retrySpeed)
            await this.setup.retrySpeed(vendor, retrySpeed, { shop })
        if (Object.keys(values).length > 0) await this.setup.app(vendor, { values }, { shop })
    }

    private record(vendor: string, shop: string): VendorRecord {
        return this.data.vendor(vendor, this.data.connection(vendor, { shop }))
    }

    private moment(run: KeptRun, vendor: string): ScenarioMoment<unknown> {
        // every account of a shop says the same trade, or none
        const places = Object.values(this.data.shop(run.shop).places)
        const kind = places.map((place) => place.kind ?? "").find((said) => said !== "") ?? ""
        const { state } = this.record(vendor, run.shop)
        return { customer: run.profile, trade: tradeOf(kind), since: run.since, heard: run.heard, state }
    }

    /** Whether an app is there; once it was seen in a run it stays so. */
    private isConnected(run: KeptRun, vendor: string): boolean {
        const { state, settings } = this.record(vendor, run.shop)
        const book = this.books.find((candidate) => candidate.vendor === vendor)
        if (book?.isConnected?.({ state, webhookUrl: settings.webhookUrl }) ?? settings.webhookUrl !== "")
            run.connected.add(vendor)
        return run.connected.has(vendor)
    }

    private async deed(
        run: KeptRun,
        vendor: string,
        deed: ScenarioDeed,
        handMs: number = HAND_MS,
    ): Promise<ScenarioOutcome> {
        await this.pause(run, handMs / run.speed)
        if (run.stopped) return missedStep("no-answer")
        return this.act(run, vendor, deed)
    }

    private async act(run: KeptRun, vendor: string, deed: ScenarioDeed): Promise<ScenarioOutcome> {
        this.isConnected(run, vendor)
        const input = deed.input(this.moment(run, vendor))
        if (input === null) return missedStep("nothing-there")
        const { now } = await this.setup.time()
        const startedAt = this.clock.now().getTime()
        try {
            const { deliveryIds } = await this.actions.run(vendor, deed.do, input, { shop: run.shop })
            Object.assign(run, { since: now, deedAt: startedAt, deliveryIds, unheard: false })
            return doneStep(this.clock.now().getTime() - startedAt)
        } catch (error) {
            // A refusal is what a person at the screen would read too; the run ends on it.
            if (isDomainError(error)) return missedStep("refused")
            throw error
        }
    }

    private async call(run: KeptRun, vendor: string, step: CallStep): Promise<ScenarioOutcome> {
        if (!this.isConnected(run, vendor)) {
            if (step.sample === undefined) return unconnectedStep()
            const shown = await this.deed(run, vendor, step.sample)
            this.hear(run, vendor, step)
            return shown.stage === "done" ? unconnectedStep("sample") : unconnectedStep()
        }
        const withinMs = run.unheard ? Math.min(step.withinMs, UNHEARD_MS) : step.withinMs
        const outcome = await this.watched(run, withinMs, () =>
            step.what(this.moment(run, vendor)) ? this.happened(run) : null,
        )
        this.hear(run, vendor, step)
        return outcome
    }

    private happened(run: KeptRun): ScenarioOutcome {
        return doneStep(this.clock.now().getTime() - run.deedAt)
    }

    private hear(run: KeptRun, vendor: string, step: CallStep): void {
        const words = step.heard?.(this.moment(run, vendor)) ?? ""
        if (words !== "") run.heard = words
    }

    private async delivery(run: KeptRun, vendor: string, step: DeliveryStep): Promise<ScenarioOutcome> {
        const outcome = await this.fared(run, vendor, step)
        run.unheard = step.what === "answered" && outcome.stage !== "done"
        return outcome
    }

    private fared(run: KeptRun, vendor: string, step: DeliveryStep): Promise<ScenarioOutcome> {
        const { settings } = this.record(vendor, run.shop)
        if (run.deliveryIds.length === 0 && settings.webhookUrl === "") {
            if (step.taken === undefined || !this.isConnected(run, vendor)) return Promise.resolve(unconnectedStep())
            return this.watched(run, step.withinMs, () =>
                step.taken?.(this.moment(run, vendor)) ? this.happened(run) : null,
            )
        }
        return this.watched(run, step.withinMs, () => {
            const { deliveries } = this.record(vendor, run.shop)
            return deliveryJudgement(
                step.what,
                deliveries.filter(({ id }) => run.deliveryIds.includes(id)),
            )
        })
    }

    /** Looks again and again until there is a judgement, the time is over or the run is stopped. */
    private async watched(run: KeptRun, leftMs: number, judge: () => ScenarioJudgement): Promise<ScenarioOutcome> {
        const found = judge()
        if (found !== null) return found
        if (leftMs <= 0 || run.stopped) return missedStep("no-answer")
        await this.pause(run, LOOK_MS)
        return this.watched(run, leftMs - LOOK_MS, judge)
    }

    /** Waits, unless the run is stopped, which ends the wait at once. */
    private pause(run: KeptRun, delayMs: number): Promise<void> {
        if (run.stopped) return Promise.resolve()
        return new Promise((resolve) => {
            const cancel = this.timer.schedule(resolve, delayMs)
            run.release = () => {
                cancel()
                resolve()
            }
        })
    }
}
