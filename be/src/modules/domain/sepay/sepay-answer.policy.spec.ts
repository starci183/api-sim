import { Test } from "@nestjs/testing"
import { sepayData, sepayServerError, sepayTooManyRequests } from "./sepay-answer.policy"

const SUBJECT: unique symbol = Symbol("sepay.answer.policy")

/** The functions under test. */
interface Subject {
    readonly sepayData: typeof sepayData
    readonly sepayServerError: typeof sepayServerError
    readonly sepayTooManyRequests: typeof sepayTooManyRequests
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sepayData, sepayServerError, sepayTooManyRequests } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the SePay answers", () => {
    it("wraps data in the envelope and keeps errors in the same shape", async () => {
        const subject = await build()
        expect(subject.sepayData({ a: 1 }).json).toEqual({
            status: 200,
            error: null,
            messages: { success: true },
            a: 1,
        })
        expect(subject.sepayServerError()).toMatchObject({ status: 500, json: { messages: { success: false } } })
        expect(subject.sepayTooManyRequests().headers).toEqual({ "x-sepay-userapi-retry-after": "1" })
    })
})
