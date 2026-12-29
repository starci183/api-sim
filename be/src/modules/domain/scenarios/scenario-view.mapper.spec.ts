import { Test } from "@nestjs/testing"
import { doneStep, WAITING_STEP } from "./scenario-outcome.policy"
import { toRunView, toScenarioView } from "./scenario-view.mapper"
import type { KeptRun, Scenario } from "./scenarios.contracts"

const SUBJECT: unique symbol = Symbol("scenario.view.mapper")

const build = async () => {
    const mapper = { toRunView, toScenarioView }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => mapper }],
    }).compile()
    return moduleRef.get<typeof mapper>(SUBJECT)
}

const words = (text: string) => ({ vi: text, en: text })

const ACROSS: Scenario = {
    id: "across-order",
    vendor: "across",
    title: words("order"),
    summary: words("asks, then pays"),
    customer: "p-an",
    steps: [
        { at: "zalo", do: "messages", title: words("asks"), input: () => ({ text: "secret of the step" }) },
        { wait: 1000 },
        { wait: 5000, title: words("your turn") },
        { at: "sepay", expect: "delivery", what: "answered", withinMs: 1000, title: words("is told") },
    ],
}

describe("toScenarioView", () => {
    it("names every vendor once, in the order a story reaches them, and keeps what a step does to itself", async () => {
        const mapper = await build()

        const view = mapper.toScenarioView(ACROSS)

        expect(view).toEqual({
            id: "across-order",
            vendor: "across",
            vendors: ["zalo", "sepay"],
            title: words("order"),
            summary: words("asks, then pays"),
            steps: [
                { kind: "do", vendor: "zalo", screen: null, title: words("asks") },
                { kind: "wait", vendor: "across", screen: null, title: null },
                { kind: "wait", vendor: "across", screen: null, title: words("your turn") },
                { kind: "expect", vendor: "sepay", screen: null, title: words("is told") },
            ],
        })
    })
})

describe("toRunView", () => {
    it("answers a copy that does not move with the run, without what only the runner needs", async () => {
        const mapper = await build()
        const run: KeptRun = {
            id: "run-1",
            scenario: "across-order",
            vendor: "across",
            shop: "tiem-mau",
            profile: "p-an",
            speed: 3,
            stage: "playing",
            startedAt: "2026-01-15T03:00:00.000Z",
            steps: [WAITING_STEP],
            stopped: false,
            release: null,
            since: "2026-01-15T03:00:00.000Z",
            deedAt: 0,
            deliveryIds: ["dlv_1"],
            heard: "",
            connected: new Set(),
            unheard: false,
        }

        const view = mapper.toRunView(run)
        run.steps[0] = doneStep(5)

        expect(view).toEqual({
            id: "run-1",
            scenario: "across-order",
            vendor: "across",
            shop: "tiem-mau",
            profile: "p-an",
            speed: 3,
            stage: "playing",
            startedAt: "2026-01-15T03:00:00.000Z",
            steps: [WAITING_STEP],
        })
    })
})
