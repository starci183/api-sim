import { Test } from "@nestjs/testing"
import { agodaSignIn, AGODA_THREADS, memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("Agoda", () => {
    it("ends every token in mode expired and takes the next one at once", async () => {
        const sim = await build()
        const old = await agodaSignIn(sim)

        await sim.setMode("expired")
        const refused = await sim.call("GET", AGODA_THREADS, { headers: old })
        const next = await sim.call("GET", AGODA_THREADS, { headers: await agodaSignIn(sim) })

        expect(memberOf(refused.json, "errors", 0, "code")).toBe("AUTHENTICATION_REQUIRED")
        expect(next.status).toBe(200)
        await sim.close()
    })

    it("answers a path it does not have in the shape of its side", async () => {
        const sim = await build()

        const answer = await sim.call("GET", "/api/v1/messaging/nothing")

        expect([answer.status, memberOf(answer.json, "errors", 0, "code")]).toEqual([404, "RESOURCE_NOT_FOUND"])
        await sim.close()
    })
})
