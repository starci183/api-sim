import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { storedDelivery, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { isRecord } from "@modules/platform/primitives"
import { TIMER, type Timer } from "@modules/platform/retry"
import {
    CONTROL_ACTION,
    CONTROL_SETUP,
    SimulationStoreService,
    type ControlActionService,
    type ControlSetupService,
} from "@modules/platform/simulation"
import { ScenariosError, ScenariosErrorCode } from "./errors/scenarios.error"
import { SCENARIO_BOOKS } from "./scenario-books.decorators"
import { ScenarioPlayerService } from "./scenario-player.service"
import type { KeptRun, Scenario, ScenarioBook, ScenarioStep } from "./scenarios.contracts"

const NOW = "2026-01-15T03:00:00.000Z"
const HOOK = "http://127.0.0.1:3000/hook"
const WORDS = { vi: "a", en: "b" }

const STORY: Scenario = { id: "sample-x", vendor: "sample", title: WORDS, summary: WORDS, customer: "p-an", steps: [] }

const SAYS: ScenarioStep = { do: "messages", title: WORDS, input: ({ customer }) => ({ profileId: customer }) }

const running = (overrides: Partial<KeptRun> = {}): KeptRun => ({
    id: "run-1",
    scenario: "sample-x",
    vendor: "sample",
    shop: "tiem-mau",
    profile: "p-an",
    speed: 1,
    stage: "playing",
    startedAt: NOW,
    steps: [],
    stopped: false,
    release: null,
    since: NOW,
    deedAt: new Date(NOW).getTime(),
    deliveryIds: [],
    ...overrides,
})

const build = async (book: Partial<ScenarioBook> = {}) => {
    const clock = new FakeClock(NOW)
    const timer = mock<Timer>()
    timer.schedule.mockImplementation((callback, delayMs) => {
        clock.advance(delayMs)
        callback()
        return () => undefined
    })
    const actions = mock<ControlActionService>()
    actions.run.mockResolvedValue({ deliveryIds: ["dlv_1"], result: null })
    const setup = mock<ControlSetupService>()
    setup.time.mockImplementation(() => Promise.resolve({ now: clock.now().toISOString(), offsetMs: 0 }))
    const record = vendorRecord({ settings: { webhookUrl: HOOK, values: { retry: "false" } } })
    const data = mock<SimulationStoreService>()
    data.connection.mockReturnValue("tiem-mau")
    data.vendor.mockReturnValue(record)
    const moduleRef = await Test.createTestingModule({
        providers: [
            ScenarioPlayerService,
            { provide: SCENARIO_BOOKS, useValue: [{ vendor: "sample", scenarios: [STORY], ...book }] },
            { provide: CONTROL_ACTION, useValue: actions },
            { provide: CONTROL_SETUP, useValue: setup },
            { provide: SimulationStoreService, useValue: data },
            { provide: TIMER, useValue: timer },
            { provide: CLOCK, useValue: clock },
        ],
    }).compile()
    return { player: moduleRef.get(ScenarioPlayerService), clock, timer, actions, setup, record }
}

const elapsed = (clock: FakeClock): number => clock.now().getTime() - new Date(NOW).getTime()

describe("ScenarioPlayerService.step", () => {
    it("passes a pause three times as fast at speed 3, but not one the viewer has to act in", async () => {
        const { player, clock } = await build()

        const quick = await player.step(running({ speed: 3 }), STORY, { wait: 3000 })
        const asked = await player.step(running({ speed: 3 }), STORY, { wait: 3000, title: WORDS })

        expect([quick.durationMs, asked.durationMs, elapsed(clock)]).toEqual([1000, 3000, 4000])
    })

    it("does a deed after the time a hand takes, and remembers what it queued and when", async () => {
        const { player } = await build()
        const run = running()

        const outcome = await player.step(run, STORY, SAYS)

        expect(outcome.stage).toBe("done")
        expect([run.deliveryIds, run.since]).toEqual([["dlv_1"], "2026-01-15T03:00:01.200Z"])
    })

    it("passes over a deed there is nothing to do with, and tells a refusal from a fault", async () => {
        const { player, actions } = await build()

        const nothing = await player.step(running(), STORY, { ...SAYS, input: () => null })
        actions.run.mockRejectedValueOnce(new ScenariosError({ code: ScenariosErrorCode.Busy }))
        const refused = await player.step(running(), STORY, SAYS)
        actions.run.mockRejectedValueOnce(new Error("broken"))

        expect([nothing.reason, refused.reason]).toEqual(["nothing-there", "refused"])
        await expect(player.step(running(), STORY, SAYS)).rejects.toThrow("broken")
    })
})

describe("ScenarioPlayerService.step, what the app is expected to do", () => {
    it("ticks a call of the app with the time since the deed, or gives up when the time is over", async () => {
        const { player, clock } = await build()
        const call = { expect: "call", withinMs: 1000, title: WORDS } as const

        const seen = await player.step(running(), STORY, { ...call, what: () => elapsed(clock) >= 400 })
        const missed = await player.step(running(), STORY, { ...call, what: () => false })

        expect([seen.stage, seen.durationMs]).toEqual(["done", 400])
        expect([missed.stage, missed.reason, elapsed(clock)]).toEqual(["missed", "no-answer", 1400])
    })

    it("shows the sample when no app is there, and says so when there is none to show", async () => {
        const { player, record } = await build()
        record.settings = { webhookUrl: "", values: {} }
        const call: ScenarioStep = { expect: "call", what: () => false, withinMs: 1000, title: WORDS }

        const shown = await player.step(running(), STORY, { ...call, sample: SAYS })
        const bare = await player.step(running(), STORY, call)

        expect([shown.stage, shown.reason, bare.stage, bare.reason]).toEqual([
            "unconnected",
            "sample",
            "unconnected",
            null,
        ])
    })

    it("asks the book whether an app is there, where a webhook address does not tell", async () => {
        const { player, record } = await build({ isConnected: () => true })
        record.settings = { webhookUrl: "", values: {} }

        const seen = await player.step(running(), STORY, {
            expect: "call",
            what: () => true,
            withinMs: 1000,
            title: WORDS,
        })

        expect(seen.stage).toBe("done")
    })

    it("judges only the webhooks of the last deed", async () => {
        const { player, record } = await build()
        const attempt = { number: 1, at: NOW, status: 200, durationMs: 48, failure: null, responseBody: "" }
        record.deliveries = [
            storedDelivery({
                id: "dlv_0",
                state: "failed",
                attempts: [{ ...attempt, status: 500, failure: "status" }],
            }),
            storedDelivery({ id: "dlv_1", state: "delivered", attempts: [attempt] }),
        ]
        const step: ScenarioStep = { expect: "delivery", what: "answered", withinMs: 1000, title: WORDS }

        const outcome = await player.step(running({ deliveryIds: ["dlv_1"] }), STORY, step)

        expect(outcome).toEqual({ stage: "done", durationMs: 48, status: 200, reason: null })
    })
})

describe("ScenarioPlayerService.under", () => {
    it("plays under the settings of the story and puts back those of before, even when it breaks", async () => {
        const { player, setup, record } = await build()
        setup.app.mockImplementation((_vendor, input) => {
            const changed = isRecord(input) && isRecord(input.values) ? String(input.values.retry) : ""
            record.settings = { ...record.settings, values: { retry: changed } }
            return Promise.resolve(mock<Awaited<ReturnType<ControlSetupService["app"]>>>())
        })
        setup.retrySpeed.mockImplementation((_vendor, speed) => {
            record.retrySpeed = speed
            return Promise.resolve(mock<Awaited<ReturnType<ControlSetupService["retrySpeed"]>>>())
        })
        const during: Array<string | undefined> = []
        const story: Scenario = { ...STORY, conditions: { retrySpeed: "fast", values: { retry: "true" } } }

        const played = player.under(story, "tiem-mau", () => {
            during.push(record.retrySpeed, record.settings.values.retry)
            return Promise.reject(new ScenariosError({ code: ScenariosErrorCode.Busy }))
        })

        await expect(played).rejects.toMatchObject({ code: "SCENARIOS_BUSY" })
        expect(during).toEqual(["fast", "true"])
        expect([record.retrySpeed, record.settings.values.retry]).toEqual(["real", "false"])
    })
})
