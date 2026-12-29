import { Test } from "@nestjs/testing"
import { jsonOf, parsedText } from "./zalo-body.policy"
import { zaloUserQuerySchema } from "./zalo.schema"

const SUBJECT: unique symbol = Symbol("zalo.body.policy")

/** The functions under test. */
interface Subject {
    readonly jsonOf: typeof jsonOf
    readonly parsedText: typeof parsedText
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { jsonOf, parsedText } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const request = (body: string) => ({
    method: "POST",
    path: "/",
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.from(body, "utf8"),
})

describe("reading a JSON text", () => {
    it("answers the value the schema reads, without the unknown members", async () => {
        const subject = await build()

        expect(subject.parsedText('{"offset":2,"extra":true}', zaloUserQuerySchema)).toEqual({ offset: 2 })
        expect(subject.jsonOf(request('{"user_id":"u1"}'), zaloUserQuerySchema)).toEqual({ user_id: "u1" })
    })

    it("answers null for no JSON, an empty body and a wrong shape", async () => {
        const subject = await build()

        for (const text of ["{", "", '{"offset":-1}', "null", "[]"]) {
            expect(subject.parsedText(text, zaloUserQuerySchema)).toBeNull()
            expect(subject.jsonOf(request(text), zaloUserQuerySchema)).toBeNull()
        }
    })
})
