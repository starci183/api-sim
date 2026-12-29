import { Test } from "@nestjs/testing"
import { GOOGLE_WEBHOOK } from "./google-webhook.policy"

const SUBJECT: unique symbol = Symbol("google.webhook.policy")

/** The functions under test. */
interface Subject {
    readonly GOOGLE_WEBHOOK: typeof GOOGLE_WEBHOOK
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ GOOGLE_WEBHOOK }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google watch delivery", () => {
    it("sends an empty body with no signature: the notice is all in the headers", async () => {
        const subject = await build()
        const settings = { webhookUrl: "", values: {} }
        const event = { type: "calendar.sync", payload: null }

        expect(subject.GOOGLE_WEBHOOK.serialize({ any: 1 }, 1)).toHaveLength(0)
        expect(
            subject.GOOGLE_WEBHOOK.sign({
                body: Buffer.alloc(0),
                settings,
                timestampSeconds: 1,
                timestampMs: 1000,
                event,
                attempt: 1,
            }),
        ).toEqual({ headers: {}, signedText: null })
    })

    it("takes the success statuses Google names and retries only the server errors", async () => {
        const subject = await build()
        const judged = (status: number) =>
            subject.GOOGLE_WEBHOOK.judge({ status, body: "" }, { webhookUrl: "", values: {} })

        for (const status of [102, 200, 201, 202, 204]) expect(judged(status)).toEqual({ ok: true })
        for (const status of [500, 502, 503, 504])
            expect(judged(status)).toEqual({ ok: false, failure: "status", retry: true })
        for (const status of [203, 301, 400, 404, 410, 501])
            expect(judged(status)).toEqual({ ok: false, failure: "status", retry: false })
    })
})
