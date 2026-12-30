import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { Test } from "@nestjs/testing"
import { createHmac } from "node:crypto"
import { SECRET_TEXT, connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"
import { KIOTVIET_WEBHOOK } from "./kiotviet-webhook.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.webhook.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

const sold = async (values: Record<string, string> = {}) => {
    const sim = await build()
    const headers = await connectedHeaders(sim)
    await register(sim, headers, "customer.update")
    await sim.configure(values)
    await sim.act("add-customer", { name: "New Person" })
    return sim
}

const hmac = (key: Buffer, body: Buffer, encoding: "hex" | "base64") =>
    createHmac("sha256", key).update(body).digest(encoding)

afterEach(stopSimulations)

describe("X-Hub-Signature", () => {
    it("is sha256= and hex by default, keyed with the decoded secret", async () => {
        const sim = await sold()
        const [hook] = sim.received

        const expected = `sha256=${hmac(Buffer.from(SECRET_TEXT, "base64"), hook?.rawBody ?? Buffer.alloc(0), "hex")}`

        expect(hook?.headers["x-hub-signature"]).toBe(expected)
        await sim.close()
    })

    it("follows the three settings", async () => {
        const sim = await sold({ signatureKey: "text", signatureEncoding: "base64", signaturePrefix: "false" })
        const [hook] = sim.received

        const expected = hmac(Buffer.from(SECRET_TEXT), hook?.rawBody ?? Buffer.alloc(0), "base64")

        expect(hook?.headers["x-hub-signature"]).toBe(expected)
        await sim.close()
    })

    it("is absent for a registration without a secret", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await sim.call("POST", "/webhooks", {
            headers,
            json: { Webhook: { Type: "customer.update", Url: sim.webhookUrl } },
        })

        await sim.act("add-customer", { name: "New Person" })

        expect(Object.keys(sim.received[0]?.headers ?? {})).not.toContain("x-hub-signature")
        await sim.close()
    })

    it("never shows the secret in the log", async () => {
        const sim = await sold()

        expect(JSON.stringify(await sim.log())).not.toContain(SECRET_TEXT)
        await sim.close()
    })
})

describe("delivery", () => {
    it("accepts 200, stops on the listed answers and retries the others", () => {
        const judged = [200, 204, 401, 405, 500].map((status) =>
            KIOTVIET_WEBHOOK.judge({ status, body: "" }, { webhookUrl: "", values: {} }),
        )

        expect(judged.map((verdict) => (verdict.ok ? "ok" : verdict.retry))).toEqual(["ok", true, false, false, true])
    })

    it("tries three times when the app fails, numbering each attempt", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "customer.update")
        sim.reply(500)

        await sim.act("add-customer", { name: "New Person" })
        await sim.forward(60_000)
        await sim.forward(600_000)
        await sim.forward(3_600_000)

        expect(sim.received).toHaveLength(3)
        expect(sim.received.map((hook) => member(parsedBody(hook.body), "Attempt"))).toEqual([1, 2, 3])
        await sim.close()
    })
})
