import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { googleGrant, googleToken } from "@tests/fixtures/builders/google.builder"
import { Test } from "@nestjs/testing"
import { googleSubject } from "./google-secret.policy"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_IDENTITY_ROUTES } from "./google-identity.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"

const SUBJECT: unique symbol = Symbol("google.identity.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async (...scopes: ReadonlyArray<string>) => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push(googleGrant({ scopes: scopes.map((name) => `https://www.googleapis.com/auth/${name}`) }))
    state.tokens.push(googleToken())
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_IDENTITY_ROUTES, seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const AUTH = { authorization: "Bearer ya29.an" }

afterEach(stopSimulations)

describe("who a Google token belongs to", () => {
    it("answers tokeninfo with the times in seconds as texts, the token in the query or the header", async () => {
        const { sim } = await build("userinfo.email", "calendar")

        const byQuery = await sim.call("GET", "/oauth2/v3/tokeninfo", { query: { access_token: "ya29.an" } })
        const byHeader = await sim.call("GET", "/tokeninfo", { headers: AUTH })

        expect(byQuery.json).toEqual({
            azp: "app-1",
            aud: "app-1",
            sub: googleSubject("p-an"),
            scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/calendar",
            exp: "1768449600",
            expires_in: "3600",
            email: "an@example.test",
            email_verified: "true",
        })
        expect(byHeader.json).toEqual(byQuery.json)
        await sim.close()
    })

    it("answers 400 invalid_token once the token is an hour old or unknown", async () => {
        const { sim } = await build("userinfo.email")

        const unknown = await sim.call("GET", "/tokeninfo", { query: { access_token: "ya29.other" } })
        await sim.forward(60 * 60 * 1000)
        const late = await sim.call("GET", "/tokeninfo", { headers: AUTH })

        for (const answer of [unknown, late])
            expect([answer.status, answer.json]).toEqual([
                400,
                { error: "invalid_token", error_description: "Invalid Value" },
            ])
        await sim.close()
    })

    it("answers userinfo with the claims of the granted scopes only", async () => {
        const { sim } = await build("userinfo.profile")

        const user = await sim.call("GET", "/v1/userinfo", { headers: AUTH })

        expect(user.json).toEqual({
            sub: googleSubject("p-an"),
            name: SEED_NAMES["p-an"],
            given_name: "An",
            family_name: SEED_NAMES["p-an"].slice(0, -" An".length),
        })
        await sim.close()
    })

    it("refuses userinfo without an identity scope", async () => {
        const { sim } = await build("calendar")

        const user = await sim.call("GET", "/oauth2/v3/userinfo", { headers: AUTH })

        expect(user.status).toBe(403)
        await sim.close()
    })
})
