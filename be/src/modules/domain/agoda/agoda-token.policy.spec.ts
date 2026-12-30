import { Test } from "@nestjs/testing"
import { agodaSignIn, AGODA_THREADS, askAgodaToken, memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.token.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the token of Agoda", () => {
    it("gives a bearer token for an hour to the right client, and refuses the rest in Agoda's words", async () => {
        const sim = await build()

        const granted = await askAgodaToken(sim)
        const wrong = await askAgodaToken(sim, { client_secret: "not-it" })
        const grant = await askAgodaToken(sim, { grant_type: "password" })
        const json = await sim.call("POST", "/token-based-authentication/v2/exchange", { json: {} })

        expect(granted.json).toMatchObject({ token_type: "Bearer", expires_in: 3600 })
        expect([wrong.status, memberOf(wrong.json, "error")]).toEqual([401, "invalid_client"])
        expect([grant.status, memberOf(grant.json, "error")]).toEqual([400, "unsupported_grant_type"])
        expect([json.status, memberOf(json.json, "error")]).toEqual([400, "invalid_request"])
        await sim.close()
    })

    it("works until the hour is over and not after", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)

        await sim.forward(3_599_000)
        const before = await sim.call("GET", AGODA_THREADS, { headers })
        await sim.forward(1000)
        const after = await sim.call("GET", AGODA_THREADS, { headers })

        expect(before.status).toBe(200)
        expect([after.status, memberOf(after.json, "errors", 0, "code")]).toEqual([401, "AUTHENTICATION_REQUIRED"])
        await sim.close()
    })
})
