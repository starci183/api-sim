import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import type { GoogleCode } from "./google.contracts"
import { GOOGLE_TOKEN_ROUTES } from "./google-token.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"

const SUBJECT: unique symbol = Symbol("google.token.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async () => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_TOKEN_ROUTES, seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const REDIRECT = "http://127.0.0.1:3000/google/callback"
const AN = "https://www.googleapis.com/auth/calendar"

/** A code a person gave the app of this simulator, good until ten minutes from the start. */
const codeOf = (clientId: string, over: Partial<GoogleCode> = {}): GoogleCode => ({
    code: "4/0sim_abc",
    clientId,
    redirectUri: REDIRECT,
    profileId: "p-an",
    scopes: [AN],
    offline: true,
    codeChallenge: null,
    expiresAt: "2026-01-15T03:10:00.000Z",
    ...over,
})

/** The client of this simulator and the two ways it calls the token endpoint. */
const clientOf = (sim: SimulationHarness) => {
    const { clientId = "", clientSecret = "" } = sim.settings.values
    const client = { client_id: clientId, client_secret: clientSecret }
    return {
        clientId,
        clientSecret,
        token: (form: Record<string, string>) => sim.call("POST", "/token", { form: { ...client, ...form } }),
        renew: (value: string, headers: Record<string, string> = {}) =>
            sim.call("POST", "/token", {
                headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
                body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(value)}&client_id=${clientId}&client_secret=${clientSecret}`,
            }),
        exchange: (form: Record<string, string> = {}) =>
            sim.call("POST", "/token", {
                form: {
                    ...client,
                    grant_type: "authorization_code",
                    code: "4/0sim_abc",
                    redirect_uri: REDIRECT,
                    ...form,
                },
            }),
    }
}

/** One member of an answer. */
const at = (value: unknown, name: string): unknown => (isRecord(value) ? value[name] : undefined)

afterEach(stopSimulations)

describe("the Google token endpoint", () => {
    it("trades a code once for an hour-long access token and, offline, a refresh token", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        state.codes.push(codeOf(app.clientId))

        const first = await app.exchange()
        const spent = await app.exchange()

        expect(at(first.json, "refresh_token")).toBe(state.grants[0]?.renewalToken)
        expect(first.json).toMatchObject({
            access_token: state.tokens[0]?.token,
            expires_in: 3599,
            scope: AN,
            token_type: "Bearer",
        })
        expect(state.tokens[0]).toMatchObject({ expiresAt: "2026-01-15T04:00:00.000Z", valid: true })
        expect(state.grants[0]?.renewalToken).toMatch(/^1\/\/sim_[0-9a-f]{48}$/)
        expect([spent.status, spent.json]).toEqual([400, { error: "invalid_grant", error_description: "Bad Request" }])
        expect(state.codes).toEqual([])
        await sim.close()
    })

    it("gives no refresh token without offline access, and an id_token only for openid", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        state.codes.push(codeOf(app.clientId, { offline: false, scopes: ["openid"] }))

        const answer = await app.exchange()

        expect(at(answer.json, "refresh_token")).toBeUndefined()
        expect(String(at(answer.json, "id_token")).split(".")).toHaveLength(3)
        expect(state.grants[0]?.renewalToken).toBeNull()
        await sim.close()
    })

    it("refuses an unknown, expired or misdirected code, and a person who is gone", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        state.codes.push(
            codeOf(app.clientId),
            codeOf(app.clientId, { code: "old", expiresAt: "2026-01-15T03:00:00.000Z" }),
            codeOf(app.clientId, { code: "gone", profileId: "p-nobody" }),
        )

        const unknown = await app.exchange({ code: "nothing" })
        const expired = await app.exchange({ code: "old" })
        const elsewhere = await app.exchange({ redirect_uri: "http://127.0.0.1:3000/other" })
        const gone = await app.exchange({ code: "gone" })

        expect([unknown, expired, gone].map((answer) => at(answer.json, "error"))).toEqual([
            "invalid_grant",
            "invalid_grant",
            "invalid_grant",
        ])
        expect(at(elsewhere.json, "error")).toBe("redirect_uri_mismatch")
        expect([state.codes, state.grants]).toMatchObject([{ length: 3 }, { length: 0 }])
        await sim.close()
    })
})

describe("the Google token checks", () => {
    it("asks for the PKCE verifier of the challenge, plain or S256", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
        state.codes.push(
            codeOf(app.clientId, { codeChallenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM" }),
            codeOf(app.clientId, { code: "plain", codeChallenge: `plain:${verifier}` }),
        )

        const missing = await app.exchange()
        const wrong = await app.exchange({ code_verifier: "another" })
        const hashed = await app.exchange({ code_verifier: verifier })
        const wrongPlain = await app.exchange({ code: "plain", code_verifier: "another" })
        const plain = await app.exchange({ code: "plain", code_verifier: verifier })

        expect([missing, wrong, wrongPlain].map((answer) => at(answer.json, "error_description"))).toEqual([
            "Invalid code verifier.",
            "Invalid code verifier.",
            "Invalid code verifier.",
        ])
        expect([hashed.status, plain.status]).toEqual([200, 200])
        await sim.close()
    })

    it("renews the access token with a refresh token, the client in a Basic header", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        state.codes.push(codeOf(app.clientId))
        const first = await app.exchange()
        const basic = Buffer.from(`${app.clientId}:${app.clientSecret}`).toString("base64")

        const next = await sim.call("POST", "/token", {
            headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
            body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(String(at(first.json, "refresh_token")))}`,
        })
        const broken = await app.renew("nope")
        const none = await app.token({ grant_type: "refresh_token" })

        expect(next.status).toBe(200)
        expect(at(next.json, "access_token")).not.toBe(at(first.json, "access_token"))
        expect(state.tokens).toHaveLength(2)
        expect([broken, none].map((answer) => at(answer.json, "error"))).toEqual(["invalid_grant", "invalid_grant"])
        await sim.close()
    })

    it("refuses a stranger with 401 and a grant type it does not have", async () => {
        const { sim } = await build()
        const app = clientOf(sim)

        const stranger = await app.token({ client_id: "other" })
        const wrong = await app.token({ client_secret: "no" })
        const password = await app.token({ grant_type: "password" })

        expect([stranger.status, at(stranger.json, "error")]).toEqual([401, "invalid_client"])
        expect([wrong.status, at(wrong.json, "error")]).toEqual([401, "invalid_client"])
        expect([password.status, at(password.json, "error")]).toEqual([400, "unsupported_grant_type"])
        await sim.close()
    })
})

describe("Google revocation", () => {
    it("revokes by access or refresh token every grant of that person to that client", async () => {
        const { sim, state } = await build()
        const app = clientOf(sim)
        state.codes.push(codeOf(app.clientId), codeOf(app.clientId, { code: "second" }))
        state.codes.push(codeOf(app.clientId, { code: "binh", profileId: "p-binh" }))
        const first = await app.exchange()
        await app.exchange({ code: "second" })
        await app.exchange({ code: "binh" })

        const revoked = await sim.call("POST", "/revoke", {
            form: { token: String(at(first.json, "access_token")) },
        })
        const again = await sim.call("POST", "/revoke", {
            query: { token: String(at(first.json, "refresh_token")) },
        })
        const renewed = await app.renew(String(at(first.json, "refresh_token")))

        expect(revoked.status).toBe(200)
        expect(state.grants.map((grant) => grant.revoked)).toEqual([true, true, false])
        expect(state.tokens.map((token) => token.valid)).toEqual([false, false, true])
        expect([again.status, at(again.json, "error")]).toEqual([400, "invalid_token"])
        expect(at(renewed.json, "error")).toBe("invalid_grant")
        await sim.close()
    })
})
