import { Test } from "@nestjs/testing"
import { apiAmount, vietnamTime } from "./sepay-format.policy"

const SUBJECT: unique symbol = Symbol("sepay.format.policy")

/** The functions under test. */
interface Subject {
    readonly vietnamTime: typeof vietnamTime
    readonly apiAmount: typeof apiAmount
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { vietnamTime, apiAmount } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the SePay formats", () => {
    it("writes Vietnam time, across the day line, and amounts with two decimals", async () => {
        const subject = await build()
        expect(subject.vietnamTime("2026-01-15T17:30:05.999Z")).toBe("2026-01-16 00:30:05")
        expect(subject.apiAmount(250_000)).toBe("250000.00")
    })
})
