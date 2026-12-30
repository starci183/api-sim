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

describe("the token guard", () => {
    it("serves the access token until two hours pass", async () => {
        const sim = await build()
        const token = await connect(sim, "user.info.basic")
        const info = () => sim.call("GET", "/v2/user/info/?fields=open_id", { headers: bearer(token) })

        await sim.forward(7_199_000)
        const before = await info()
        await sim.forward(1000)
        const after = await info()

        expect([before.status, after.status]).toEqual([200, 401])
        await sim.close()
    })
})
