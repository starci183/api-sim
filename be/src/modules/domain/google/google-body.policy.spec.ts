import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { googleFileSchema, googleStopSchema } from "./google.schema"
import { jsonBody, jsonText } from "./google-body.policy"

const SUBJECT: unique symbol = Symbol("google.body.policy")

/** The functions under test. */
interface Subject {
    readonly jsonBody: typeof jsonBody
    readonly jsonText: typeof jsonText
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { jsonBody, jsonText } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google request bodies", () => {
    it("reads JSON as the schema keeps it, and an empty body as an empty object", async () => {
        const subject = await build()
        expect(subject.jsonText('{"name":"a","extra":1}', googleFileSchema)).toEqual({ name: "a" })
        expect(subject.jsonText("", googleFileSchema)).toEqual({})
    })

    it("answers null for a text that is no JSON or does not fit the schema", async () => {
        const subject = await build()
        const bad = ["{", "null", "[]", '"a"', '{"name":1}', '{"parents":["a","b"]}']
        expect(bad.map((text) => subject.jsonText(text, googleFileSchema))).toEqual(bad.map(() => null))
        expect(subject.jsonText("", googleStopSchema)).toBeNull()
    })

    it("reads the bytes of a call as UTF-8", async () => {
        const subject = await build()
        const request = mock<SimulationRequest>({ rawBody: Buffer.from('{"name":"\u2014"}', "utf8") })
        expect(subject.jsonBody(request, googleFileSchema)).toEqual({ name: "\u2014" })
    })
})
