import { Test } from "@nestjs/testing"
import {
    sepayV2Data,
    sepayV2Invalid,
    sepayV2NotFound,
    sepayV2ServerError,
    sepayV2TooManyRequests,
    sepayV2Unauthorized,
} from "./sepay-v2-answer.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2.answer.policy")

/** The functions under test. */
interface Subject {
    readonly sepayV2Data: typeof sepayV2Data
    readonly sepayV2Invalid: typeof sepayV2Invalid
    readonly sepayV2NotFound: typeof sepayV2NotFound
    readonly sepayV2ServerError: typeof sepayV2ServerError
    readonly sepayV2TooManyRequests: typeof sepayV2TooManyRequests
    readonly sepayV2Unauthorized: typeof sepayV2Unauthorized
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: {
                    sepayV2Data,
                    sepayV2Invalid,
                    sepayV2NotFound,
                    sepayV2ServerError,
                    sepayV2TooManyRequests,
                    sepayV2Unauthorized,
                },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the answers of SePay API v2", () => {
    it("puts the payload under data, with meta for a list only", async () => {
        const subject = await build()
        expect(subject.sepayV2Data([1], { pagination: {} }).json).toEqual({
            status: "success",
            data: [1],
            meta: { pagination: {} },
        })
        expect(subject.sepayV2Data({}).json).toEqual({ status: "success", data: {} })
    })

    it.each([
        [(subject: Subject) => subject.sepayV2Unauthorized(), 401, "unauthorized"],
        [(subject: Subject) => subject.sepayV2NotFound(), 404, "not_found"],
        [(subject: Subject) => subject.sepayV2Invalid("x"), 422, "validation_error"],
        [(subject: Subject) => subject.sepayV2TooManyRequests(), 429, "rate_limited"],
        [(subject: Subject) => subject.sepayV2ServerError(), 500, "server_error"],
    ])("uses real statuses and an error_code", async (answer, status, code) => {
        const subject = await build()
        expect(answer(subject)).toMatchObject({ status, json: { status: "error", error_code: code } })
    })

    it("says when to come back after the limit", async () => {
        const subject = await build()
        expect(subject.sepayV2TooManyRequests().headers).toMatchObject({ "retry-after": "1", "x-ratelimit-limit": "3" })
    })
})
