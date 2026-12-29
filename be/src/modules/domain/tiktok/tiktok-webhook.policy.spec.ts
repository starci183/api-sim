import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { TIKTOK_WEBHOOK } from "./tiktok-webhook.policy"

const SUBJECT: unique symbol = Symbol("tiktok.webhook.policy")

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_WEBHOOK }],
    }).compile()
    return moduleRef.get<typeof TIKTOK_WEBHOOK>(SUBJECT)
}

describe("the TikTok webhook", () => {
    it("signs time and raw body with the client secret, and accepts 200 only", async () => {
        const subject = await build()
        const settings = { webhookUrl: "", values: { clientSecret: "s3cret" } }
        const signature = createHmac("sha256", "s3cret").update('1700000000.{"a":1}').digest("hex")

        const signed = subject.sign({
            body: Buffer.from('{"a":1}'),
            settings,
            timestampSeconds: 1_700_000_000,
            timestampMs: 1_700_000_000_000,
            event: { type: "video.publish.completed", payload: {} },
            attempt: 1,
        })

        expect(signed.headers["tiktok-signature"]).toBe(`t=1700000000,s=${signature}`)
        expect(subject.judge({ status: 200, body: "" }, settings)).toEqual({ ok: true })
        expect(subject.judge({ status: 201, body: "" }, settings)).toEqual({
            ok: false,
            failure: "status",
            retry: true,
        })
        expect(subject.retryDelaysMs.reduce((sum, delay) => sum + delay, 0)).toBeLessThanOrEqual(72 * 3_600_000)
    })
})
