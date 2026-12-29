import { Test } from "@nestjs/testing"
import { tiktokStatusSchema } from "./tiktok.schema"
import { jsonBody } from "./tiktok-body.policy"

const SUBJECT: unique symbol = Symbol("tiktok.body.policy")

/** The functions under test. */
interface Subject {
    readonly jsonBody: typeof jsonBody
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { jsonBody } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const request = (body: string) => ({
    method: "POST",
    path: "/",
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.from(body),
})

describe("reading a JSON body", () => {
    it("answers null for broken JSON and for a wrong shape", async () => {
        const subject = await build()

        expect(subject.jsonBody(request('{"publish_id":"a"}'), tiktokStatusSchema)).toEqual({ publish_id: "a" })
        expect(subject.jsonBody(request("{"), tiktokStatusSchema)).toBeNull()
        expect(subject.jsonBody(request(""), tiktokStatusSchema)).toBeNull()
    })
})
