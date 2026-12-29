import { Test } from "@nestjs/testing"
import { deliveryJudgement } from "./scenario-outcome.policy"
import type { WatchedDelivery } from "./scenarios.contracts"

const SUBJECT: unique symbol = Symbol("scenario.outcome.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => deliveryJudgement }],
    }).compile()
    return moduleRef.get<typeof deliveryJudgement>(SUBJECT)
}

const TAKEN = { status: 200, durationMs: 40, failure: null } as const
const FAILED = { status: 500, durationMs: 9, failure: "status" } as const

const sent = (state: WatchedDelivery["state"], ...attempts: WatchedDelivery["attempts"]): WatchedDelivery => ({
    state,
    attempts,
})

describe("deliveryJudgement", () => {
    it.each([
        ["answered", [sent("sending")], null],
        [
            "answered",
            [sent("delivered", TAKEN), sent("delivered", { ...TAKEN, durationMs: 70 })],
            ["done", 70, 200, null],
        ],
        ["answered", [sent("waiting", FAILED)], ["missed", 9, 500, "app-error"]],
        ["answered", [], ["missed", null, null, "not-sent"]],
        ["failed", [sent("sending")], null],
        ["failed", [sent("waiting", FAILED)], ["done", 9, 500, null]],
        ["failed", [sent("delivered", TAKEN)], ["missed", null, null, "no-failure"]],
        ["resent", [sent("waiting", FAILED)], null],
        ["resent", [sent("delivered", FAILED, TAKEN)], ["done", 40, 200, null]],
        ["resent", [sent("delivered", TAKEN)], ["missed", null, null, "no-failure"]],
        ["resent", [sent("failed", FAILED, FAILED)], ["missed", 9, 500, "app-error"]],
    ] as const)("judges webhooks expected to be %s: %j", async (what, deliveries, expected) => {
        const judge = await build()

        const found = judge(what, deliveries)

        expect(found && [found.stage, found.durationMs, found.status, found.reason]).toEqual(expected)
    })
})
