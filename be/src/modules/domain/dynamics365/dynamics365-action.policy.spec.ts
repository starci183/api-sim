import { Test } from "@nestjs/testing"
import { DYNAMICS_ACTIONS } from "./dynamics365-action.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.action.policy")

/** What the testing module hands out. */
interface Subject {
    readonly DYNAMICS_ACTIONS: typeof DYNAMICS_ACTIONS
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ DYNAMICS_ACTIONS }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Dynamics 365 actions", () => {
    it("offers the eight things people do, each with an example its form takes", async () => {
        const { DYNAMICS_ACTIONS: actions } = await build()

        expect(actions.map(({ name }) => name)).toEqual([
            "web-lead",
            "lead-status",
            "qualify",
            "contact",
            "account",
            "deal",
            "close",
            "delete",
        ])
        expect(actions.filter((action) => action.summary === "")).toEqual([])
    })
})
