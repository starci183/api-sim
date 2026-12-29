import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { paymentCode } from "./sepay-action.policy"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const SUBJECT: unique symbol = Symbol("sepay.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

describe("the transfers action", () => {
    it("finds the word that starts with the prefix, in any case, and nothing else", () => {
        expect(paymentCode("CK dh12a ok", "DH")).toBe("dh12a")
        expect(paymentCode("ADH12", "DH")).toBeNull()
        expect(paymentCode("DH 12", "DH")).toBeNull()
        expect(paymentCode("DH12", "")).toBeNull()
        expect(paymentCode("a.b7", "a.")).toBe("a.b7")
    })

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
            { amount: 0, content: "x" },
            { amount: 1.5, content: "x" },
            { amount: 1, content: "x", extra: true },
            { amount: 1, content: "x", accountId: "9" },
            { amount: 90_000_000, content: "x", direction: "out" },
        ]

        for (const input of bad)
            await expect(sim.act("transfers", input)).rejects.toMatchObject({ code: "SEPAY_INPUT_INVALID" })

        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})
