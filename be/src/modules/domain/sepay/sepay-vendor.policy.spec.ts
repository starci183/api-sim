import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

/** The call an app makes with its token. */
const list = (sim: SimulationHarness, query: Record<string, string> = {}) =>
    sim.call("GET", "/userapi/transactions/list", {
        query,
        headers: { authorization: `Bearer ${sim.settings.values.apiToken}` },
    })

const SUBJECT: unique symbol = Symbol("sepay.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("SePay as an app uses it", () => {
    it("transfers, signs the webhook over timestamp and raw body, and shows the same transfer in the API", async () => {
        const sim = await build()
        await sim.configure({ authMode: "hmac" })

        const { deliveryIds } = await sim.act("transfers", { amount: 250_000, content: "DH1024 thanh toan" })

        const [hook] = sim.received
        const timestamp = String(Math.floor(sim.clock.now().getTime() / 1000))
        const signature = createHmac("sha256", sim.settings.values.webhookSecret ?? "")
            .update(`${timestamp}.${hook?.body}`)
            .digest("hex")
        expect(deliveryIds).toHaveLength(1)
        expect(hook?.headers["x-sepay-timestamp"]).toBe(timestamp)
        expect(hook?.headers["x-sepay-signature"]).toBe(`sha256=${signature}`)
        await expect(new Response(hook?.body).json()).resolves.toMatchObject({
            id: 1004,
            gateway: "Vietcombank",
            transactionDate: "2026-01-15 10:00:00",
            code: "DH1024",
            transferType: "in",
            transferAmount: 250_000,
        })
        const answer = await list(sim, { since_id: "1004" })
        expect(answer.json).toMatchObject({
            transactions: [{ id: "1004", amount_in: "250000.00", code: "DH1024" }],
        })
        expect((await sim.view()).deliveries[0]?.state).toBe("delivered")
        await sim.close()
    })
})

describe("SePay in the five modes", () => {
    it("sends the same webhook twice in duplicate mode", async () => {
        const sim = await build()
        await sim.setMode("duplicate", { times: 1 })

        await sim.act("transfers", { amount: 1000, content: "DH1" })

        expect(sim.received).toHaveLength(2)
        expect(sim.received[1]?.body).toBe(sim.received[0]?.body)
        await sim.close()
    })

    it("answers 500 after the work in error mode, with the transfer still there on the next call", async () => {
        const sim = await build()
        await sim.act("transfers", { amount: 1000, content: "DH1" })
        await sim.setMode("error", { errorKind: "after", times: 1 })

        const failed = await list(sim)
        const again = await list(sim, { limit: "1" })

        expect(failed.status).toBe(500)
        expect(again.json).toMatchObject({ transactions: [{ id: "1004" }] })
        await sim.close()
    })

    it("refuses every token route while mode expired lasts, since there is no refresh", async () => {
        const sim = await build()
        await sim.setMode("expired", { times: 1 })

        const first = await list(sim)
        const second = await list(sim)

        expect([first.status, second.status]).toEqual([401, 401])
        await sim.close()
    })

    it("sends again on the seven published steps, then gives up", async () => {
        const sim = await build()
        await sim.configure({ retryOnServerError: "true" })
        sim.reply(500, "down")
        await sim.act("transfers", { amount: 1000, content: "DH1" })

        for (const minutes of [1, 1, 2, 3, 5, 8, 13]) {
            const before = sim.received.length
            await sim.forward(minutes * 60_000 - 1)
            expect(sim.received).toHaveLength(before)
            await sim.forward(1)
            expect(sim.received).toHaveLength(before + 1)
        }

        expect((await sim.view()).deliveries[0]?.state).toBe("failed")
        await sim.close()
    })
})
