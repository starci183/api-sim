import { Test } from "@nestjs/testing"
import { zaloError, zaloExpired, zaloNotFound, zaloOauthError, zaloOk, zaloServerError } from "./zalo-answer.policy"

const SUBJECT: unique symbol = Symbol("zalo.answer.policy")

/** The functions under test. */
interface Subject {
    readonly zaloOk: typeof zaloOk
    readonly zaloError: typeof zaloError
    readonly zaloOauthError: typeof zaloOauthError
    readonly zaloNotFound: typeof zaloNotFound
    readonly zaloServerError: typeof zaloServerError
    readonly zaloExpired: typeof zaloExpired
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: { zaloOk, zaloError, zaloOauthError, zaloNotFound, zaloServerError, zaloExpired },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the shapes of a Zalo answer", () => {
    it("adds error 0 to a success and leaves data out when there is none", async () => {
        const subject = await build()

        expect(subject.zaloOk({ a: 1 }, { metadata: { total: 1 } })).toEqual({
            status: 200,
            json: { data: { a: 1 }, metadata: { total: 1 }, error: 0, message: "Success" },
        })
        expect(subject.zaloOk()).toStrictEqual({ status: 200, json: { error: 0, message: "Success" } })
    })

    it("answers a refusal with HTTP 200 and the code, in the API and in the OAuth shape", async () => {
        const subject = await build()

        expect(subject.zaloError(-201, "bad")).toEqual({ status: 200, json: { error: -201, message: "bad" } })
        expect(subject.zaloOauthError(-14002, "Invalid app id")).toEqual({
            status: 200,
            json: {
                error: -14002,
                error_name: "Invalid app id",
                error_reason: "Invalid app id",
                error_description: "Invalid app id",
            },
        })
        expect(subject.zaloExpired()).toEqual({
            status: 200,
            json: { error: -220, message: "access_token is expired or removed" },
        })
    })

    it("answers 404 to an unknown path and 500 to a failure", async () => {
        const subject = await build()

        expect([subject.zaloNotFound().status, subject.zaloServerError().status]).toEqual([404, 500])
    })
})
