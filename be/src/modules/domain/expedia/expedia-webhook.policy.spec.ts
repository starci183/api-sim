import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"
import { EXPEDIA_WEBHOOK, expediaSignature } from "./expedia-webhook.policy"

const SUBJECT: unique symbol = Symbol("expedia.webhook.policy")

const receipt = (status: number) => ({ status, headers: {}, body: "" })

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("how a notification of Expedia is sent", () => {
    it("takes 200 and nothing else as received", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => EXPEDIA_WEBHOOK }],
        }).compile()
        const policy = moduleRef.get<typeof EXPEDIA_WEBHOOK>(SUBJECT)

        const verdicts = [200, 204, 500].map(
            (status) => policy.judge(receipt(status), { webhookUrl: "", values: {} }).ok,
        )

        expect([policy.timeoutMs, ...verdicts]).toEqual([10_000, true, false, false])
    })

    it("writes one Base64 HMAC of time, dot and body for each secret", () => {
        const one = createHmac("sha256", "a").update("1.{}").digest("base64")
        const two = createHmac("sha256", "b").update("1.{}").digest("base64")

        expect(expediaSignature("1", "{}", ["a", "b"])).toBe(`sha256=${one},${two}`)
    })

    it("signs what goes to the address of the settings with the signing secret of the shop", async () => {
        const sim = await build()

        await sim.act("cancel", { reservationId: "2187114000" })

        const [sent] = sim.received
        const { apiKey, signingSecret = "" } = sim.settings.values
        const timestamp = sent?.headers["x-eg-notification-timestamp"] ?? ""
        expect(sent?.headers["api-key"]).toBe(apiKey)
        expect(sent?.headers["x-eg-notification-signature-v2"]).toBe(
            expediaSignature(timestamp, sent?.body ?? "", [signingSecret]),
        )
    })
})
