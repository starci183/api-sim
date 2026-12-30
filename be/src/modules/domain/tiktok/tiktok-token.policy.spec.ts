import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_VENDOR }, ...simulationProviders(TIKTOK_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TIKTOK_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, name: string): unknown => (isRecord(value) ? value[name] : undefined)

const REDIRECT = "http://127.0.0.1:3000/tiktok/callback"

/** Signs a sample person in as an app does, and answers the token body. */
const connect = async (sim: SimulationHarness, scope: string, profileId = "p-an") => {
    const { clientKey = "", clientSecret = "" } = sim.settings.values
    const page = await sim.call("GET", "/v2/auth/authorize/", {
        query: { client_key: clientKey, redirect_uri: REDIRECT, scope, response_type: "code" },
    })
    const requestId = new URL(page.headers.location ?? "").searchParams.get("request")
    const { result } = await sim.act("sign-in", { requestId, allow: true, profileId })
    const code = new URL(String(at(result, "redirectTo"))).searchParams.get("code") ?? ""
    const token = await sim.call("POST", "/v2/oauth/token/", {
        form: {
            client_key: clientKey,
            client_secret: clientSecret,
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT,
        },
    })
    return token.json
}

/** The headers of a signed-in call. */
const bearer = (token: unknown) => ({ authorization: `Bearer ${String(at(token, "access_token"))}` })

afterEach(stopSimulations)

describe("the OAuth endpoints", () => {
    it("refuses a wrong client, grant type, refresh token and revoked token", async () => {
        const sim = await build()
        const client = {
            client_key: sim.settings.values.clientKey ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
        }
        const call = (path: string, form: Record<string, string>) => sim.call("POST", path, { form })

        const stranger = await call("/v2/oauth/token/", { ...client, client_secret: "no" })
        const grantType = await call("/v2/oauth/token/", { ...client, grant_type: "password" })
        const unknown = await call("/v2/oauth/token/", { ...client, grant_type: "refresh_token" })
        const revoked = await call("/v2/oauth/revoke/", { ...client, token: "nothing" })

        expect([stranger.status, stranger.json]).toMatchObject([401, { error: "invalid_client" }])
        expect(grantType.json).toMatchObject({ error: "unsupported_grant_type" })
        expect(unknown.json).toMatchObject({ error: "invalid_grant" })
        expect(revoked.json).toMatchObject({ error: "invalid_grant" })
        await sim.close()
    })

    it("lets the app revoke its own access token, which then opens nothing", async () => {
        const sim = await build()
        const token = await connect(sim, "user.info.basic")
        const form = {
            client_key: sim.settings.values.clientKey ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
            token: String(at(token, "access_token")),
        }

        const revoked = await sim.call("POST", "/v2/oauth/revoke/", { form })
        const after = await sim.call("GET", "/v2/user/info/?fields=open_id", { headers: bearer(token) })

        expect(revoked.status).toBe(200)
        expect(after.status).toBe(401)
        await sim.close()
    })
})
