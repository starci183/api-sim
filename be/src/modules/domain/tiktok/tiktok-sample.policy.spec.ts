import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import { ControlSetupService } from "@modules/platform/simulation"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.sample.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_VENDOR }, ...simulationProviders(TIKTOK_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TIKTOK_VENDOR>(SUBJECT))
    const disconnect = () => moduleRef.get(ControlSetupService).app("tiktok", { webhookUrl: "" })
    return { sim, disconnect }
}

const REFUSED = { code: "TIKTOK_INPUT_INVALID" }
const CONNECTED = { code: "TIKTOK_APP_CONNECTED" }

afterEach(stopSimulations)

describe("the sample video at TikTok", () => {
    it("waits like one an app sent, and is then published on the account", async () => {
        const { sim, disconnect } = await build()
        await disconnect()

        const { deliveryIds, result } = await sim.act("sample-publish", { profileId: "p-em", title: "Hello" })
        await sim.act("publish-finish", { publishId: isRecord(result) ? result.id : "" })

        expect(deliveryIds).toEqual([])
        expect(sim.state).toHaveProperty("videos.0.title", "Hello")
        expect(sim.state).toHaveProperty("publishes.0.status", "PUBLISH_COMPLETE")
        expect(sim.received).toEqual([])
        await sim.close()
    })

    it("is refused while an app is connected, and for a person there is none of", async () => {
        const { sim, disconnect } = await build()

        await expect(sim.act("sample-publish", { profileId: "p-an", title: "Hello" })).rejects.toMatchObject(CONNECTED)
        await disconnect()
        await expect(sim.act("sample-publish", { profileId: "nobody", title: "Hello" })).rejects.toMatchObject({
            code: "TIKTOK_PROFILE_NOT_CHOSEN",
        })
        await expect(sim.act("sample-publish", { profileId: "p-an" })).rejects.toMatchObject(REFUSED)
        await sim.close()
    })
})
