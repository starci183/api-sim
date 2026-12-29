import { Test } from "@nestjs/testing"
import { SimulationErrorCode } from "./errors/simulation.error"
import { checkedValues } from "./setting-values.policy"

const SETTING_VALUES_POLICY: unique symbol = Symbol("simulation.setting-values.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly checkedValues: typeof checkedValues
}

const fields = [
    { key: "token", kind: "secret", initial: "x" },
    { key: "auth", kind: "choice", choices: ["none", "key"], initial: "key" },
    { key: "retry", kind: "toggle", initial: "false" },
] as const

describe("checkedValues", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SETTING_VALUES_POLICY, useValue: { checkedValues } }],
        }).compile()
        subject = moduleRef.get<Subject>(SETTING_VALUES_POLICY)
    })

    it("passes values that fit their fields", () => {
        expect(subject.checkedValues(fields, { token: "abc", auth: "none", retry: "true" })).toEqual({
            token: "abc",
            auth: "none",
            retry: "true",
        })
    })

    it.each([{ other: "x" }, { token: 5 }, { token: "x".repeat(2001) }, { auth: "maybe" }, { retry: "yes" }])(
        "refuses %j",
        (values) => {
            expect(() => subject.checkedValues(fields, values)).toThrow(SimulationErrorCode.InputInvalid)
        },
    )
})
