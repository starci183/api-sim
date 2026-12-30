import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member, tokenForm } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.token.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("POST /connect/token", () => {
    it("gives a bearer token of one day for the client id and secret", async () => {
        const sim = await build()

        const answer = await sim.call("POST", "/connect/token", { form: tokenForm(sim) })

        expect([answer.status, member(answer.json, "expires_in"), member(answer.json, "token_type")]).toEqual([
            200,
            86_400,
            "Bearer",
        ])
        expect(String(member(answer.json, "access_token"))).toMatch(/^sim_kv_[0-9a-f]{64}$/)
        await sim.close()
    })

    it("takes scope as well as scopes, and refuses another scope, grant or secret", async () => {
        const sim = await build()
        const { scopes, ...form } = tokenForm(sim)
        const ask = (change: Record<string, string>) =>
            sim.call("POST", "/connect/token", { form: { ...form, ...change } })

        const singular = await ask({ scope: scopes ?? "" })
        const otherScope = await ask({ scopes: "Other" })
        const otherGrant = await ask({ scopes: scopes ?? "", grant_type: "password" })
        const otherSecret = await ask({ scopes: scopes ?? "", client_secret: "wrong" })

        expect([singular.status, otherScope.json, otherGrant.json, otherSecret.status, otherSecret.json]).toEqual([
            200,
            { error: "invalid_scope" },
            { error: "unsupported_grant_type" },
            400,
            { error: "invalid_client" },
        ])
        await sim.close()
    })

    it("gives no token while the connection is switched off", async () => {
        const sim = await build()
        await sim.configure({ apiOn: "false" })

        const answer = await sim.call("POST", "/connect/token", { form: tokenForm(sim) })

        expect(answer.json).toEqual({ error: "invalid_client" })
        await sim.close()
    })

    it("ends a token after its day", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        await sim.forward(86_400_000)
        const answer = await sim.call("GET", "/branches", { headers })

        expect(answer.status).toBe(401)
        await sim.close()
    })
})
