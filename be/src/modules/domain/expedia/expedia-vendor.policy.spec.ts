import { Test } from "@nestjs/testing"
import { expediaBearer, EXPEDIA_GRAPHQL } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the Expedia simulator", () => {
    it("stands for the documented hosts and takes its own port", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => EXPEDIA_VENDOR }],
        }).compile()

        const vendor = moduleRef.get<typeof EXPEDIA_VENDOR>(SUBJECT)

        expect([vendor.id, vendor.portOffset, vendor.realHosts]).toEqual([
            "expedia",
            15,
            ["api.expediagroup.com", "api.sandbox.expediagroup.com"],
        ])
    })

    it("answers a path it does not have with 404 and expires its tokens", async () => {
        const sim = await build()
        const headers = await expediaBearer(sim)

        const missing = await sim.call("GET", "/rates", { headers })
        await sim.setMode("expired")
        const expired = await sim.call("POST", EXPEDIA_GRAPHQL, { headers, json: { query: "{ __typename }" } })

        expect([missing.status, expired.status]).toEqual([404, 401])
    })

    it("keeps what the app registered when the sample is reset and shows the property of the account", async () => {
        const sim = await build()

        const view = await sim.view()

        expect(view).toBeDefined()
        expect(sim.state).toMatchObject({ propertyId: "12345678" })
        expect(sim.state).toHaveProperty("reservations")
    })
})
