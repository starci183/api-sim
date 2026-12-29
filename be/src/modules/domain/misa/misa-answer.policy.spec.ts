import { Test } from "@nestjs/testing"
import { misaBadParam, misaExpired, misaNotFound, misaOk, misaServerError } from "./misa-answer.policy"

const SUBJECT: unique symbol = Symbol("misa.answer.policy")

/** The functions under test. */
interface Subject {
    readonly misaBadParam: typeof misaBadParam
    readonly misaExpired: typeof misaExpired
    readonly misaNotFound: typeof misaNotFound
    readonly misaOk: typeof misaOk
    readonly misaServerError: typeof misaServerError
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { misaBadParam, misaExpired, misaNotFound, misaOk, misaServerError } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("MISA's envelope", () => {
    it("carries the data of a success", async () => {
        const subject = await build()
        expect(subject.misaOk([1])).toEqual({
            status: 200,
            json: { Success: true, ErrorCode: "", ErrorMessage: "", Data: [1] },
        })
    })

    it.each([
        [(subject: Subject) => subject.misaBadParam("x"), 200, "InvalidParam"],
        [(subject: Subject) => subject.misaExpired(), 401, "ExpiredToken"],
        [(subject: Subject) => subject.misaNotFound(), 404, "Exception"],
        [(subject: Subject) => subject.misaServerError(), 500, "Exception"],
    ])("names the code of a refusal", async (answer, status, code) => {
        const subject = await build()
        expect(answer(subject)).toMatchObject({ status, json: { Success: false, ErrorCode: code } })
    })
})
