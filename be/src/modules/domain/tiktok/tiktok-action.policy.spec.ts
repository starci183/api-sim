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

describe("the TikTok actions", () => {
    it("redirects a refusal to the app with the error and the state", async () => {
        const sim = await build()
        const page = await sim.call("GET", "/v2/auth/authorize/", {
            query: {
                client_key: sim.settings.values.clientKey ?? "",
                redirect_uri: "http://127.0.0.1:3000/back?keep=1",
                scope: "user.info.basic",
                response_type: "code",
                state: "s1",
            },
        })
        const requestId = new URL(page.headers.location ?? "").searchParams.get("request")

        const { result } = await sim.act("sign-in", { requestId, allow: false })

        const back = new URL(String(at(result, "redirectTo")))
        expect(Object.fromEntries(back.searchParams)).toMatchObject({ keep: "1", error: "access_denied", state: "s1" })
        await expect(sim.act("sign-in", { requestId, allow: false })).rejects.toMatchObject({
            code: "TIKTOK_PAGE_CLOSED",
        })
        await sim.close()
    })

    it("tells the app when the person removes it, and ends the token", async () => {
        const sim = await build()
        const token = await connect(sim, "user.info.basic")

        await sim.act("revoke", { profileId: "p-an" })
        const after = await sim.call("GET", "/v2/user/info/?fields=open_id", { headers: bearer(token) })

        expect(after.status).toBe(401)
        await expect(new Response(sim.received[0]?.body).json()).resolves.toMatchObject({
            event: "authorization.removed",
            user_openid: at(token, "open_id"),
            content: '{"reason":1}',
        })
        await expect(sim.act("revoke", { profileId: "p-an" })).rejects.toMatchObject({ code: "TIKTOK_NOT_CONNECTED" })
        await sim.close()
    })

    it("refuses wrong bodies", async () => {
        const sim = await build()

        for (const [name, input] of [
            ["sign-in", {}],
            ["publish-finish", { publishId: "nope" }],
            ["revoke", { profileId: 1 }],
        ] as const)
            await expect(sim.act(name, input)).rejects.toHaveProperty(
                "code",
                expect.stringMatching(/^(TIKTOK_INPUT_INVALID|TIKTOK_PUBLISH_MISSING)$/),
            )
        await sim.close()
    })
})
