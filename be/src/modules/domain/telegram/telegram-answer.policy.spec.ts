import { Test } from "@nestjs/testing"
import { telegramFailed, telegramOk, telegramRefused, refusal, badRequest } from "./telegram-answer.policy"

const SUBJECT: unique symbol = Symbol("telegram.answer.policy")

/** What is under test. */
interface Subject {
    readonly telegramFailed: typeof telegramFailed
    readonly telegramOk: typeof telegramOk
    readonly telegramRefused: typeof telegramRefused
    readonly refusal: typeof refusal
    readonly badRequest: typeof badRequest
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { telegramFailed, telegramOk, telegramRefused, refusal, badRequest } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the answers of the Bot API", () => {
    it("carry ok with the result, or the code with its words", async () => {
        const subject = await build()

        expect(subject.telegramOk({ result: [1] })).toEqual({ status: 200, json: { ok: true, result: [1] } })
        expect(subject.telegramFailed(401, "Unauthorized")).toEqual({
            status: 401,
            json: { ok: false, error_code: 401, description: "Unauthorized" },
        })
    })

    it("say the seconds to wait only when there are some", async () => {
        const subject = await build()

        expect(subject.telegramRefused(subject.refusal(429, "Too Many Requests", 7)).json).toEqual({
            ok: false,
            error_code: 429,
            description: "Too Many Requests",
            parameters: { retry_after: 7 },
        })
        expect(subject.telegramRefused(subject.badRequest("no")).json).toEqual({
            ok: false,
            error_code: 400,
            description: "Bad Request: no",
        })
    })
})
