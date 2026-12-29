import { Test } from "@nestjs/testing"
import { tiktokServerError, tiktokExpired, tiktokNotFound } from "./tiktok-answer.policy"

const SUBJECT: unique symbol = Symbol("tiktok.answer.policy")

/** The functions under test. */
interface Subject {
    readonly tiktokServerError: typeof tiktokServerError
    readonly tiktokExpired: typeof tiktokExpired
    readonly tiktokNotFound: typeof tiktokNotFound
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { tiktokServerError, tiktokExpired, tiktokNotFound } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const request = (path: string) => ({
    method: "POST",
    path,
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.from(""),
})

describe("the TikTok errors", () => {
    it("keeps the shape of the endpoint called", async () => {
        const subject = await build()

        expect(subject.tiktokServerError(request("/v2/oauth/token/"))).toMatchObject({
            status: 500,
            json: { error: "server_error" },
        })
        expect(subject.tiktokServerError(request("/v2/user/info/"))).toMatchObject({
            status: 500,
            json: { error: { code: "internal_error" } },
        })
        expect(subject.tiktokExpired(request("/v2/user/info/")).status).toBe(401)
        expect(subject.tiktokNotFound(request("/nowhere")).status).toBe(404)
    })
})
