import { Test } from "@nestjs/testing"
import { createHmac } from "node:crypto"
import { META_SEED_COPY } from "./messages/meta.messages"
import { META_WEBHOOK, RETRY_DELAYS_MS, escapedJson } from "./webhook.policy"

const SUBJECT: unique symbol = Symbol("meta.webhook.policy")
/** The functions under test. */
interface Subject {
    readonly META_WEBHOOK: typeof META_WEBHOOK
    readonly RETRY_DELAYS_MS: typeof RETRY_DELAYS_MS
    readonly escapedJson: typeof escapedJson
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ META_WEBHOOK, RETRY_DELAYS_MS, escapedJson }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Meta webhook", () => {
    it("escapes Vietnamese and emoji-free text to lower-case \\uXXXX and keeps the value", async () => {
        const policy = await build()
        const payload = { text: META_SEED_COPY.askSize }
        const body = policy.escapedJson(payload)
        expect([...body].every((byte) => byte < 128)).toBe(true)
        expect(body.toString()).toContain("\\u01a1i")
        await expect(new Response(body.toString()).json()).resolves.toEqual(payload)
    })

    it("signs the bytes with the app secret", async () => {
        const policy = await build()
        const body = policy.escapedJson({ text: META_SEED_COPY.hours })
        const signature = policy.META_WEBHOOK.sign({
            body,
            settings: { webhookUrl: "", values: { appSecret: "k" } },
            timestampSeconds: 1,
            timestampMs: 1000,
            event: { type: "messages", payload: {} },
            attempt: 1,
        })
        expect(signature.headers).toEqual({
            "x-hub-signature-256": `sha256=${createHmac("sha256", "k").update(body).digest("hex")}`,
        })
    })

    it("accepts 200 only, within 5 seconds, and retries within 36 hours", async () => {
        const policy = await build()
        const settings = { webhookUrl: "", values: {} }
        expect(policy.META_WEBHOOK.judge({ status: 200, body: "" }, settings)).toEqual({ ok: true })
        expect(policy.META_WEBHOOK.judge({ status: 201, body: "" }, settings)).toMatchObject({ ok: false, retry: true })
        expect(policy.META_WEBHOOK.timeoutMs).toBe(5000)
        expect(policy.META_WEBHOOK.scheduleIsPublished).toBe(false)
        expect(policy.RETRY_DELAYS_MS.reduce((sum, delay) => sum + delay, 0)).toBeLessThanOrEqual(36 * 3_600_000)
    })
})
