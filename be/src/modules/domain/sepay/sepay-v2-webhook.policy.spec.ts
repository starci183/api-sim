import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2.webhook")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("what became of a SePay webhook", () => {
    it.each([
        ['{"success": true}', true],
        ['{"success": false}', false],
    ])("is kept as the app answered %s", async (body, accepted) => {
        const sim = await build()
        sim.reply(200, body)

        await sim.act("transfers", { amount: 1000, content: "DH1" })
        const kept = isRecord(sim.state) && isRecord(sim.state.webhookAccepted) ? sim.state.webhookAccepted : {}

        expect(Object.values(kept)).toEqual([accepted])
        await sim.close()
    })
})
