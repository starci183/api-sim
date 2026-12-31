import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ControlSetupService } from "@modules/platform/simulation"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.sample.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
    const disconnect = () => moduleRef.get(ControlSetupService).app("zalo", { webhookUrl: "" })
    return { sim, disconnect }
}

afterEach(stopSimulations)

describe("the sample answer at Zalo", () => {
    it("shows the words in the chat as the account's, and calls nobody", async () => {
        const { sim, disconnect } = await build()
        await disconnect()

        const { deliveryIds, result } = await sim.act("sample-answer", { profileId: "p-an", text: "Hello" })

        expect(deliveryIds).toEqual([])
        expect(result).toMatchObject({ from: "oa", kind: "text", text: "Hello", isSample: true })
        expect(sim.received).toEqual([])
        await sim.close()
    })

    it("is refused while an app is connected, and to a person there is none of", async () => {
        const { sim, disconnect } = await build()

        await expect(sim.act("sample-answer", { profileId: "p-an", text: "Hello" })).rejects.toMatchObject({
            code: "ZALO_APP_CONNECTED",
            params: { message: "An app is connected here; it answers by itself." },
        })
        await disconnect()
        await expect(sim.act("sample-answer", { profileId: "nobody", text: "Hello" })).rejects.toMatchObject({
            code: "ZALO_PROFILE_MISSING",
            params: { message: "There is no such profile." },
        })
        await sim.close()
    })
})
