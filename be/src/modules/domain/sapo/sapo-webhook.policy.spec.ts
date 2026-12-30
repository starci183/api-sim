import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.webhook.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

const headers = (sim: SimulationHarness) => ({
    authorization: `Basic ${Buffer.from(`${sim.settings.values.apiKey ?? ""}:${sim.settings.values.apiSecret ?? ""}`).toString("base64")}`,
})

afterEach(stopSimulations)

describe("SAPO_WEBHOOK", () => {
    it("tries once and names the topic only when signing is on", async () => {
        const sim = await build()
        await sim.configure({ signWebhooks: "true" })
        await sim.call("POST", "/admin/webhooks.json", {
            headers: headers(sim),
            json: { webhook: { topic: "orders/paid", address: sim.webhookUrl, format: "json" } },
        })
        sim.reply(500)
        await sim.act("payment", { orderId: 450_000_001 })
        await sim.forward(3_600_000)
        await sim.close()
        expect(sim.received.map((each) => each.headers["x-sapo-topic"])).toEqual(["orders/paid"])
    })
})
