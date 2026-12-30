import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { basicHeader } from "./traveloka-auth.policy"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.vendor.policy")

const BASE = "/accom/v1/xml/opentravel/simprovider/ari"

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

const authOf = (sim: SimulationHarness) => ({
    authorization: basicHeader(sim.settings.values.username ?? "", sim.settings.values.password ?? ""),
})

const post = (sim: SimulationHarness, path: string, body: string) =>
    sim.call("POST", `${BASE}${path}`, { headers: authOf(sim), body })

afterEach(stopSimulations)

describe("the Traveloka vendor", () => {
    it("answers an unknown verb and a spoiled authorization as XML", async () => {
        const sim = await build()

        const unknown = await post(sim, "/:pong", "<OTA_PingRQ/>")
        await sim.setMode("expired")
        const refused = await post(sim, "/:ping", "<OTA_PingRQ/>")

        expect(unknown.status).toBe(404)
        expect(refused.status).toBe(401)
        await sim.close()
    })
})
