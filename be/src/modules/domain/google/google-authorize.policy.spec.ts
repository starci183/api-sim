import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_AUTHORIZE_ROUTE } from "./google-authorize.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"

const SUBJECT: unique symbol = Symbol("google.authorize.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async () => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    const vendor = { ...GOOGLE_VENDOR, routes: [GOOGLE_AUTHORIZE_ROUTE], seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const REDIRECT = "http://127.0.0.1:3000/google/callback"

const queryOf = (clientId = "", over: Record<string, string> = {}) => ({
    client_id: clientId,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: "openid email",
    ...over,
})

afterEach(stopSimulations)

describe("the Google sign-in page", () => {
    it("keeps the request and sends the browser to the consent screen", async () => {
        const { sim, state } = await build()
        const query = queryOf(sim.settings.values.clientId, {
            state: "xyz",
            access_type: "offline",
            login_hint: "an@example.test",
            nonce: "n-1",
            code_challenge: "abc",
            code_challenge_method: "S256",
        })

        const answer = await sim.call("GET", "/o/oauth2/v2/auth", { query })

        const request = state.signInRequests[0]
        const screen = new URL(answer.headers.location ?? "")
        expect([answer.status, screen.pathname, screen.searchParams.get("request")]).toEqual([
            302,
            "/google/consent",
            request?.id,
        ])
        expect(request?.id).toMatch(/^[0-9a-f]{24}\.bi0x$/)
        expect(request).toMatchObject({
            clientId: sim.settings.values.clientId,
            redirectUri: REDIRECT,
            state: "xyz",
            scopes: ["openid", "email"],
            offline: true,
            codeChallenge: "abc",
            loginHint: "an@example.test",
            at: "2026-01-15T03:00:00.000Z",
        })
        await sim.close()
    })

    it("marks a challenge that is not S256 as plain, and keeps what was not sent empty", async () => {
        const { sim, state } = await build()
        const { clientId } = sim.settings.values

        await sim.call("GET", "/o/oauth2/v2/auth", { query: queryOf(clientId, { code_challenge: "abc" }) })
        await sim.call("GET", "/o/oauth2/v2/auth", { query: queryOf(clientId) })

        expect(state.signInRequests.map((request) => request.codeChallenge)).toEqual(["plain:abc", null])
        expect(state.signInRequests[1]).toMatchObject({ state: null, offline: false, loginHint: null })
        expect(state.signInRequests[1]?.id).toMatch(/^[0-9a-f]{24}$/)
        await sim.close()
    })

    it("shows an error page without a redirect for what the app got wrong", async () => {
        const { sim, state } = await build()
        const good = queryOf(sim.settings.values.clientId)
        const wrong: ReadonlyArray<readonly [Record<string, string>, string]> = [
            [{ client_id: "other" }, "invalid_client"],
            [{ client_id: "" }, "invalid_client"],
            [{ redirect_uri: "javascript:alert(1)" }, "redirect_uri_mismatch"],
            [{ redirect_uri: "/relative" }, "redirect_uri_mismatch"],
            [{ response_type: "token" }, "unsupported_response_type"],
            [{ scope: "" }, "invalid_scope"],
            [{ scope: "openid unknown" }, "invalid_scope"],
            [{ code_challenge: "abc", code_challenge_method: "S512" }, "invalid_request"],
        ]

        for (const [over, error] of wrong) {
            const answer = await sim.call("GET", "/o/oauth2/v2/auth", { query: { ...good, ...over } })
            expect([answer.status, answer.headers.location, answer.text]).toEqual([
                400,
                undefined,
                `Error 400: ${error}`,
            ])
        }
        expect(state.signInRequests).toEqual([])
        await sim.close()
    })
})
