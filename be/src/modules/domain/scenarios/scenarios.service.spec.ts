import { Test } from "@nestjs/testing"
import { FakeClock, fakeIds, mock } from "@starci/jest-preset"
import { withOneShop } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { IDS } from "@modules/platform/ids"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { SIM_ACTIVITY, type SimActivityFrame, type SimActivityService } from "@modules/platform/sim-activity"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { SimulationStoreService } from "@modules/platform/simulation"
import { SCENARIO_BOOKS } from "./scenario-books.decorators"
import { doneStep, missedStep } from "./scenario-outcome.policy"
import { ScenarioPlayerService } from "./scenario-player.service"
import type { Scenario, ScenarioOutcome } from "./scenarios.contracts"
import { ScenariosService } from "./scenarios.service"

/** A reader who may see every shop. */
const EVERY_SHOP = (): boolean => true

const NOW = "2026-01-15T03:00:00.000Z"
const WORDS = { vi: "a", en: "b" }
const SAYS = { do: "messages", title: WORDS, input: () => ({}) }

const story = (id: string, vendor: string): Scenario => ({
    id,
    vendor,
    title: WORDS,
    summary: WORDS,
    customer: "p-binh",
    steps: [SAYS, { wait: 1000 }, { ...SAYS, at: "other" }],
})

const person = (id: string): SimulationProfile => ({ ...mock<SimulationProfile>(), id })

const build = async () => {
    const player = mock<ScenarioPlayerService>()
    player.under.mockImplementation((_scenario, _shop, work) => work())
    player.step.mockResolvedValue(doneStep(5))
    player.payment.mockReturnValue(null)
    const data = mock<SimulationStoreService>()
    withOneShop(data)
    data.peopleOf.mockReturnValue([person("p-an"), person("p-binh")])
    const told: Array<SimActivityFrame> = []
    const activity = mock<SimActivityService>()
    activity.publish.mockImplementation((frame) => {
        told.push(frame)
    })
    const books = [
        { vendor: "sample", scenarios: [story("sample-x", "sample")] },
        { vendor: "across", scenarios: [story("across-x", "across")] },
    ]
    const moduleRef = await Test.createTestingModule({
        providers: [
            ScenariosService,
            { provide: SCENARIO_BOOKS, useValue: books },
            { provide: ScenarioPlayerService, useValue: player },
            { provide: SimulationStoreService, useValue: data },
            { provide: SIM_ACTIVITY, useValue: activity },
            { provide: IDS, useValue: fakeIds() },
            { provide: CLOCK, useValue: new FakeClock(NOW) },
            { provide: LOGGER, useValue: mock<Logger>() },
        ],
    }).compile()
    return { scenarios: moduleRef.get(ScenariosService), player, told }
}

/** Holds the player in its first step until it is let go. */
const held = (player: Awaited<ReturnType<typeof build>>["player"]) => {
    const gate = { resolve: (_outcome: ScenarioOutcome): void => undefined }
    const first = new Promise<ScenarioOutcome>((resolve) => {
        gate.resolve = resolve
    })
    player.step.mockReturnValueOnce(first)
    return gate
}

/** Lets everything that is ready run. */
const settled = () => new Promise<void>((resolve) => setImmediate(resolve))

describe("ScenariosService.list", () => {
    it("lists the stories of one vendor, or all, with every vendor a story reaches", async () => {
        const { scenarios } = await build()

        const one = await scenarios.list("sample")
        const all = await scenarios.list()

        expect(one.map(({ id, vendors }) => [id, vendors])).toEqual([["sample-x", ["sample", "other"]]])
        expect(one[0]?.steps.map(({ kind, vendor }) => [kind, vendor])).toEqual([
            ["do", "sample"],
            ["wait", "sample"],
            ["do", "other"],
        ])
        expect(all.map(({ id }) => id)).toEqual(["sample-x", "across-x"])
    })
})

describe("ScenariosService.start, a transfer", () => {
    it("tells a transfer while the customer still writes it, and keeps it with what came of it", async () => {
        const { scenarios, player } = await build()
        const payment = { amount: 390_000, content: "SO9001" }
        player.payment.mockReturnValueOnce(payment)
        const gate = held(player)

        const { id } = await scenarios.start({ scenario: "sample-x" })
        const during = await scenarios.run(id, EVERY_SHOP)
        gate.resolve(doneStep(5))
        await settled()
        const over = await scenarios.run(id, EVERY_SHOP)

        expect(during.steps[0]).toMatchObject({ stage: "running", payment })
        expect(over.steps.map((step) => [step.stage, step.payment])).toEqual([
            ["done", payment],
            ["done", null],
            ["done", null],
        ])
    })
})

describe("ScenariosService.start", () => {
    it("answers the run at once and plays it on, telling every move", async () => {
        const { scenarios, told } = await build()

        const begun = await scenarios.start({ scenario: "sample-x" })
        await settled()
        const over = await scenarios.run(begun.id, EVERY_SHOP)

        expect(begun).toMatchObject({ shop: "tiem-mau", profile: "p-binh", speed: 1, stage: "playing", startedAt: NOW })
        expect([over.stage, ...over.steps.map(({ stage }) => stage)]).toEqual(["finished", "done", "done", "done"])
        const run = { type: "scenario", run: begun.id, scenario: "sample-x", vendor: "sample", shop: "tiem-mau" }
        const step = (index: number, stage: string, durationMs: number | null) => ({
            ...run,
            stage: "playing",
            step: { index, stage, durationMs },
        })
        expect(told).toEqual([
            step(0, "running", null),
            step(0, "done", 5),
            step(1, "running", null),
            step(1, "done", 5),
            step(2, "running", null),
            step(2, "done", 5),
            { ...run, stage: "finished", step: null },
        ])
    })

    it("plays one story at a shop at a time", async () => {
        const { scenarios, player } = await build()
        const gate = held(player)
        await scenarios.start({ scenario: "sample-x" })

        await expect(scenarios.start({ scenario: "across-x" })).rejects.toMatchObject({ code: "SCENARIOS_BUSY" })

        gate.resolve(doneStep(1))
        await settled()
        await expect(scenarios.start({ scenario: "across-x" })).resolves.toMatchObject({ vendor: "across" })
    })

    it("refuses a story or a person there is none of", async () => {
        const { scenarios } = await build()

        await expect(scenarios.start({ scenario: "none" })).rejects.toMatchObject({ code: "SCENARIOS_NOT_FOUND" })
        await expect(scenarios.start({ scenario: "sample-x", profile: "nobody" })).rejects.toMatchObject({
            code: "SCENARIOS_NOT_FOUND",
        })
        await expect(scenarios.recent()).resolves.toEqual([])
    })

    it("goes on after a miss, and ends where the vendor refuses or the work breaks", async () => {
        const { scenarios, player } = await build()
        player.step.mockResolvedValueOnce(missedStep("no-answer")).mockResolvedValueOnce(missedStep("refused"))
        const refused = await scenarios.start({ scenario: "sample-x" })
        await settled()
        player.step.mockRejectedValueOnce(new Error("broken"))
        const broken = await scenarios.start({ scenario: "sample-x" })
        await settled()

        const first = await scenarios.run(refused.id, EVERY_SHOP)
        const second = await scenarios.run(broken.id, EVERY_SHOP)

        expect([first.stage, ...first.steps.map(({ stage }) => stage)]).toEqual([
            "failed",
            "missed",
            "missed",
            "waiting",
        ])
        expect(second.stage).toBe("failed")
        await expect(scenarios.recent("tiem-mau")).resolves.toEqual([second, first])
        await expect(scenarios.recent("s-2")).resolves.toEqual([])
    })
})

describe("ScenariosService.run", () => {
    it("is as unknown to a reader who may not see its shop", async () => {
        const { scenarios } = await build()
        const { id } = await scenarios.start({ scenario: "across-x" })

        await expect(scenarios.run(id, () => false)).rejects.toMatchObject({ code: "SCENARIOS_NOT_FOUND" })
        await expect(scenarios.run(id, () => true)).resolves.toMatchObject({ id })
    })
})

describe("ScenariosService.stop", () => {
    it("ends a run where it is, once, and plays nothing more of it", async () => {
        const { scenarios, player, told } = await build()
        const gate = held(player)
        const { id } = await scenarios.start({ scenario: "across-x" })
        await settled()

        const stopped = await scenarios.stop(id, EVERY_SHOP)
        gate.resolve(doneStep(1))
        await settled()
        await scenarios.stop(id, EVERY_SHOP)

        expect(stopped.stage).toBe("stopped")
        await expect(scenarios.run(id, EVERY_SHOP)).resolves.toMatchObject({
            stage: "stopped",
            steps: [{ stage: "waiting" }, { stage: "waiting" }, { stage: "waiting" }],
        })
        expect(told).toMatchObject([
            { stage: "playing", vendor: "", step: { index: 0, stage: "running" } },
            { stage: "stopped", vendor: "", step: null },
        ])
        await expect(scenarios.stop("none", EVERY_SHOP)).rejects.toMatchObject({ code: "SCENARIOS_NOT_FOUND" })
    })

    it("does not end a run at a shop the caller may not see", async () => {
        const { scenarios } = await build()
        const { id } = await scenarios.start({ scenario: "across-x" })

        await expect(scenarios.stop(id, () => false)).rejects.toMatchObject({ code: "SCENARIOS_NOT_FOUND" })
    })
})
