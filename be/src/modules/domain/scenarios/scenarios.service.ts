import { Injectable, type OnModuleDestroy } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { isDomainError } from "@modules/platform/errors"
import { InjectIds, type Ids } from "@modules/platform/ids"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { eachInOrder } from "@modules/platform/primitives"
import { InjectSimActivity, type SimActivityFrame, type SimActivityService } from "@modules/platform/sim-activity"
import type { SimulationStoreService } from "@modules/platform/simulation"
import { ScenariosError, ScenariosErrorCode } from "./errors/scenarios.error"
import { InjectScenarioBooks, InjectSimulationData } from "./scenario-books.decorators"
import { runningStep, WAITING_STEP } from "./scenario-outcome.policy"
import { ScenarioPlayerService } from "./scenario-player.service"
import { toRunView, toScenarioView } from "./scenario-view.mapper"
import type {
    KeptRun,
    Scenario,
    ScenarioBook,
    ScenarioOutcome,
    ScenarioRunStage,
    ScenarioRunView,
    ScenarioStart,
    ScenarioStep,
    ScenarioView,
    ShopIsShown,
} from "./scenarios.contracts"
import { ScenariosLogEvent } from "./scenarios.log-events"

/** Tells the frame of a story among those of the stream. */
interface ScenarioTold {
    readonly type: "scenario"
}

type ScenarioFrame = Extract<SimActivityFrame, ScenarioTold>

const KEPT_RUNS = 50

const notFound = (id: string): ScenariosError =>
    new ScenariosError({ code: ScenariosErrorCode.NotFound, params: { id } })

@Injectable()
/** The stories, and their runs: one at a time at a shop. Runs are kept in memory, as the log is. */
export class ScenariosService implements OnModuleDestroy {
    /** The newest first. */
    private runs: Array<KeptRun> = []

    constructor(
        @InjectScenarioBooks() private readonly books: ReadonlyArray<ScenarioBook>,
        private readonly player: ScenarioPlayerService,
        @InjectSimulationData() private readonly data: SimulationStoreService,
        @InjectSimActivity() private readonly activity: SimActivityService,
        @InjectIds() private readonly ids: Ids,
        @InjectClock() private readonly clock: Clock,
        @InjectLogger() private readonly logger: Logger,
    ) {}

    /** Every story, or those of one vendor (`across` for those over several). */
    list(vendor?: string): Promise<ReadonlyArray<ScenarioView>> {
        const books = this.books.filter((book) => vendor === undefined || book.vendor === vendor)
        return Promise.resolve(books.flatMap(({ scenarios }) => scenarios.map((scenario) => toScenarioView(scenario))))
    }

    /** Begins a story at a shop and answers its run at once; refused while another one plays there. */
    start(asked: ScenarioStart): Promise<ScenarioRunView> {
        return Promise.resolve().then(() => {
            const scenario = this.scenario(asked.scenario)
            const shop = this.data.shop(asked.shop).id
            if (this.runs.some((run) => run.shop === shop && run.stage === "playing"))
                throw new ScenariosError({ code: ScenariosErrorCode.Busy })
            const now = this.clock.now()
            const run: KeptRun = {
                id: this.ids.next(),
                scenario: scenario.id,
                vendor: scenario.vendor,
                shop,
                profile: this.customer(scenario, shop, asked.profile),
                speed: asked.speed ?? 1,
                stage: "playing",
                startedAt: now.toISOString(),
                steps: scenario.steps.map(() => WAITING_STEP),
                stopped: false,
                release: null,
                since: now.toISOString(),
                deedAt: now.getTime(),
                deliveryIds: [],
                heard: "",
                connected: new Set(),
                unheard: false,
            }
            const shops = new Set(this.data.shops().map(({ id }) => id))
            const ofShop = this.runs.filter((each) => each.shop === shop).slice(0, KEPT_RUNS - 1)
            const isKept = (each: KeptRun): boolean =>
                each.shop === shop ? ofShop.includes(each) : each.stage === "playing" || shops.has(each.shop)
            this.runs = [run, ...this.runs.filter((each) => isKept(each))]
            void this.perform(run, scenario)
            return toRunView(run)
        })
    }

    /** The runs of one shop, or of all, the newest first. */
    recent(shop?: string): Promise<ReadonlyArray<ScenarioRunView>> {
        return Promise.resolve(
            this.runs.filter((run) => shop === undefined || run.shop === shop).map((run) => toRunView(run)),
        )
    }

    /** One run with every step so far; one at a shop the reader may not see is as unknown as no run. */
    run(id: string, isShown: ShopIsShown): Promise<ScenarioRunView> {
        return Promise.resolve().then(() => {
            return toRunView(this.shownRun(id, isShown))
        })
    }

    /** Ends a run where it is; one that is over stays as it is. What was done at the vendor stays done. */
    stop(id: string, isShown: ShopIsShown): Promise<ScenarioRunView> {
        return Promise.resolve().then(() => {
            const run = this.shownRun(id, isShown)
            this.end(run, "stopped")
            return toRunView(run)
        })
    }

    /** Ends every run, so no pause outlives the app. */
    onModuleDestroy(): void {
        for (const run of this.runs) this.end(run, "stopped")
    }

    private scenario(id: string): Scenario {
        const found = this.books.flatMap(({ scenarios }) => scenarios).find((scenario) => scenario.id === id)
        if (!found) throw notFound(id)
        return found
    }

    /** Who plays the customer: the one asked for, or the one of the story, or the first person of a loaded world. */
    private customer(scenario: Scenario, shop: string, asked: string | undefined): string {
        const people = this.data.peopleOf(shop).map(({ id }) => id)
        if (asked !== undefined && !people.includes(asked)) throw notFound(asked)
        return asked ?? people.find((id) => id === scenario.customer) ?? people[0] ?? scenario.customer
    }

    private shownRun(id: string, isShown: ShopIsShown): KeptRun {
        const run = this.runs.find((candidate) => candidate.id === id)
        if (!run || !isShown(run.shop)) throw notFound(id)
        return run
    }

    private async perform(run: KeptRun, scenario: Scenario): Promise<void> {
        try {
            await this.player.under(scenario, run, () =>
                eachInOrder([...scenario.steps.entries()], ([index, step]) => this.play(run, scenario, step, index)),
            )
            this.end(run, "finished")
        } catch (error) {
            // A shop deleted in the middle is refused by the simulator: an end of the story, no fault of it.
            if (!isDomainError(error)) this.logger.error(ScenariosLogEvent.RunBroke, error, { scenario: run.scenario })
            this.end(run, "failed")
        }
    }

    private async play(run: KeptRun, scenario: Scenario, step: ScenarioStep, index: number): Promise<void> {
        if (run.stopped) return
        const payment = this.player.payment(run, scenario, step)
        this.move(run, index, runningStep(payment))
        const outcome = { ...(await this.player.step(run, scenario, step)), payment }
        if (run.stopped) {
            run.steps[index] = WAITING_STEP
            return
        }
        this.move(run, index, outcome)
        if (outcome.reason === "refused") this.end(run, "failed")
    }

    private move(run: KeptRun, index: number, outcome: ScenarioOutcome): void {
        run.steps[index] = outcome
        const { stage, durationMs } = outcome
        if (stage !== "waiting") this.tell(run, { index, stage, durationMs })
    }

    /** Ends a run once; what still waits in it goes on at once and finds it stopped. */
    private end(run: KeptRun, stage: Exclude<ScenarioRunStage, "playing">): void {
        if (run.stopped) return
        run.stopped = true
        run.stage = stage
        run.release?.()
        this.tell(run, null)
    }

    private tell(run: KeptRun, step: ScenarioFrame["step"]): void {
        const vendor = run.vendor === "across" ? "" : run.vendor
        const { id, scenario, shop, stage } = run
        this.activity.publish({ type: "scenario", run: id, scenario, vendor, shop, stage, step })
    }
}
