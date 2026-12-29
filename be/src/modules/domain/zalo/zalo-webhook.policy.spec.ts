import { createHash } from "node:crypto"
import { Test } from "@nestjs/testing"
import { ZALO_WEBHOOK } from "./zalo-webhook.policy"

const SUBJECT: unique symbol = Symbol("zalo.webhook.policy")

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_WEBHOOK }],
    }).compile()
    return moduleRef.get<typeof ZALO_WEBHOOK>(SUBJECT)
}

const BODY = '{"timestamp":"1700000000000"}'
const MAC = createHash("sha256").update(`app-1${BODY}1700000000000oa-secret`).digest("hex")

/** One try of an event, signed with invented keys. */
const inputOf = (signaturePrefix: string, attempt: number) => ({
    body: Buffer.from(BODY),
    settings: { webhookUrl: "", values: { appId: "app-1", oaSecretKey: "oa-secret", signaturePrefix } },
    timestampSeconds: 1,
    timestampMs: 1000,
    event: { type: "follow", payload: { timestamp: "1700000000000" } },
    attempt,
})

describe("the Zalo webhook", () => {
    it("signs app id, body, the body's timestamp and the OA secret, with the mac= prefix", async () => {
        const subject = await build()

        expect(subject.sign(inputOf("true", 1))).toEqual({
            headers: { "x-zevent-signature": `mac=${MAC}` },
            signedText: `app-1${BODY}1700000000000`,
        })
    })

    it("drops the prefix when the setting is off and counts the retry", async () => {
        const subject = await build()

        expect(subject.sign(inputOf("false", 3)).headers).toEqual({ "x-zevent-signature": MAC, num_retry: "2" })
    })

    it("accepts 200 only and never retries an answer", async () => {
        const subject = await build()
        const settings = inputOf("true", 1).settings

        expect(subject.judge({ status: 200, body: "" }, settings)).toEqual({ ok: true })
        for (const status of [201, 400, 500])
            expect(subject.judge({ status, body: "" }, settings)).toEqual({
                ok: false,
                failure: "status",
                retry: false,
            })
    })

    it("sends the payload as compact JSON and retries a missed connection within the hour", async () => {
        const subject = await build()

        expect(subject.serialize({ a: "x" }, 1).toString("utf8")).toBe('{"a":"x"}')
        expect(subject.retriesUnreachable).toBe(true)
        expect(subject.retryDelaysMs).toEqual([30_000, 300_000, 900_000, 1_800_000, 3_600_000])
    })
})
