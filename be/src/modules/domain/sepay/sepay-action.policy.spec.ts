import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const SUBJECT: unique symbol = Symbol("sepay.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the transfers action", () => {
    it("says why no webhook was sent and sends code null when there is none", async () => {
        const sim = await build()
        await sim.act("transfers", { amount: 1000, content: "no code" })
        await expect(new Response(sim.received[0]?.body).json()).resolves.toMatchObject({ code: null })

        await sim.configure({ skipWithoutCode: "true" })
        const noCode = await sim.act("transfers", { amount: 1000, content: "no code" })
        await sim.configure({ eventType: "in" })
        const out = await sim.act("transfers", { amount: 1000, content: "DH1", direction: "out", accountId: "2" })

        expect(noCode).toMatchObject({ deliveryIds: [], result: { skipped: "no-code", deliveryId: null } })
        expect(out).toMatchObject({ result: { skipped: "event-type", amountOut: 1000, accumulated: 999_000 } })
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })

    it("refuses a wrong body, an unknown account and more money than the account holds", async () => {
        const sim = await build()
        const bad = [
            [{ amount: 0, content: "x" }, "SEPAY_INPUT_INVALID"],
            [{ amount: 1.5, content: "x" }, "SEPAY_INPUT_INVALID"],
            [{ amount: 1, content: "x", extra: true }, "SEPAY_INPUT_INVALID"],
            [{ amount: 1, content: "x", accountId: "9" }, "SEPAY_ACCOUNT_MISSING"],
            [{ amount: 90_000_000, content: "x", direction: "out" }, "SEPAY_MONEY_SHORT"],
        ] as const

        for (const [input, code] of bad) await expect(sim.act("transfers", input)).rejects.toHaveProperty("code", code)

        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})
