import { createHash, createHmac } from "node:crypto"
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
const VERIFIER = "a-verifier-that-is-long-enough-for-pkce-0123456789"

/** The sign-in with PKCE, as far as the code. */
const codeFor = async (sim: SimulationHarness) => {
    const page = await sim.call("GET", "/v2/auth/authorize/", {
        query: {
            client_key: sim.settings.values.clientKey ?? "",
            redirect_uri: REDIRECT,
            scope: "user.info.basic,video.publish",
            response_type: "code",
            state: "xyz",
            code_challenge: createHash("sha256").update(VERIFIER).digest("hex"),
            code_challenge_method: "S256",
        },
    })
    const screen = new URL(page.headers.location ?? "")
    expect([page.status, screen.pathname]).toEqual([302, "/tiktok/authorize"])
    const { result } = await sim.act("sign-in", {
        requestId: screen.searchParams.get("request"),
        allow: true,
        profileId: "p-an",
    })
    const back = new URL(String(at(result, "redirectTo")))
    expect(`${back.origin}${back.pathname}`).toBe(REDIRECT)
    expect(back.searchParams.get("state")).toBe("xyz")
    expect(back.searchParams.get("scopes")).toBe("user.info.basic,video.publish")
    return back.searchParams.get("code") ?? ""
}

const tokenCall = (sim: SimulationHarness, form: Record<string, string>) =>
    sim.call("POST", "/v2/oauth/token/", {
        form: {
            client_key: sim.settings.values.clientKey ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
            ...form,
        },
    })

/** The renewal as an app sends it: a form text. */
const renew = (sim: SimulationHarness, old: string) =>
    tokenCall(sim, Object.fromEntries(new URLSearchParams(`grant_type=refresh_token&refresh_token=${old}`)))

const exchange = (sim: SimulationHarness, code: string, verifier = VERIFIER) =>
    tokenCall(sim, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, code_verifier: verifier })

const post = (sim: SimulationHarness, token: unknown) =>
    sim.call("POST", "/v2/post/publish/video/init/", {
        headers: { authorization: `Bearer ${String(at(token, "access_token"))}` },
        json: {
            post_info: { privacy_level: "SELF_ONLY", brand_content_toggle: false, brand_organic_toggle: false },
            source_info: { source: "PULL_FROM_URL", video_url: "https://media.example.test/a.mp4" },
        },
    })

afterEach(stopSimulations)

describe("TikTok as an app uses it", () => {
    it("signs in with PKCE, posts, and receives a webhook it can verify", async () => {
        const sim = await build()
        const code = await codeFor(sim)

        const wrong = await exchange(sim, code, "another-verifier")
        const token = await exchange(sim, code)
        const spent = await exchange(sim, code)
        const started = await post(sim, token.json)
        await sim.forward(5000)

        expect(wrong.json).toMatchObject({ error: "invalid_grant" })
        expect(token.json).toMatchObject({ expires_in: 7200, refresh_expires_in: 15_552_000, token_type: "Bearer" })
        expect(spent.status).toBe(400)
        const publishId = at(at(started.json, "data"), "publish_id")
        const [hook] = sim.received
        const seconds = Math.floor(sim.clock.now().getTime() / 1000)
        const signature = createHmac("sha256", sim.settings.values.clientSecret ?? "")
            .update(`${seconds}.${hook?.body}`)
            .digest("hex")
        expect(hook?.headers["tiktok-signature"]).toBe(`t=${seconds},s=${signature}`)
        await expect(new Response(hook?.body).json()).resolves.toMatchObject({
            event: "video.publish.completed",
            client_key: sim.settings.values.clientKey,
            user_openid: at(token.json, "open_id"),
            content: JSON.stringify({ share_id: publishId }),
        })
        await sim.close()
    })

    it("rotates the refresh token and refuses the old one at once", async () => {
        const sim = await build()
        const first = await exchange(sim, await codeFor(sim))
        const old = String(at(first.json, "refresh_token"))

        const next = await renew(sim, old)
        const again = await renew(sim, old)
        const oldAccess = await post(sim, first.json)

        expect(next.status).toBe(200)
        expect(at(next.json, "refresh_token")).not.toBe(old)
        expect(again.json).toMatchObject({ error: "invalid_grant" })
        expect(oldAccess.status).toBe(401)
        await sim.close()
    })
})

describe("TikTok in the five modes", () => {
    it("sends the webhook twice in duplicate mode", async () => {
        const sim = await build()
        const token = await exchange(sim, await codeFor(sim))
        await sim.setMode("duplicate", { times: 1 })

        await post(sim, token.json)
        await sim.forward(5000)

        expect(sim.received).toHaveLength(2)
        expect(sim.received[1]?.body).toBe(sim.received[0]?.body)
        await sim.close()
    })

    it("keeps the publish when it answers 500 after the work", async () => {
        const sim = await build()
        const token = await exchange(sim, await codeFor(sim))
        await sim.setMode("error", { errorKind: "after", times: 1 })

        const failed = await post(sim, token.json)
        await sim.forward(5000)

        expect(failed.json).toMatchObject({ error: { code: "internal_error" } })
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })

    it("breaks the access token in mode expired, and a refresh repairs it", async () => {
        const sim = await build()
        const first = await exchange(sim, await codeFor(sim))
        await sim.setMode("expired")

        const refused = await post(sim, first.json)
        const next = await renew(sim, String(at(first.json, "refresh_token")))
        const served = await post(sim, next.json)

        expect(refused.json).toMatchObject({ error: { code: "access_token_invalid" } })
        expect(served.status).toBe(200)
        await sim.close()
    })
})
