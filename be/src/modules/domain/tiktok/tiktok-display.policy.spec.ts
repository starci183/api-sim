import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

/** The name of the built-in shop, not that of the played person who signs in. */
const SHOP_NAME: unknown = expect.stringMatching(/^Ti.m M.u$/)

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

describe("the display API", () => {
    it("gives the fields asked for, within the scopes allowed", async () => {
        const sim = await build()
        const token = await connect(sim, "user.info.basic")
        const info = (fields: string) => sim.call("GET", `/v2/user/info/?fields=${fields}`, { headers: bearer(token) })

        const basic = await info("open_id,display_name")
        const beyond = await info("open_id,follower_count")
        const unknown = await info("password")
        const videos = await sim.call("POST", "/v2/video/list/?fields=id", { headers: bearer(token), json: {} })

        expect(basic.json).toMatchObject({
            data: { user: { open_id: at(token, "open_id"), display_name: SHOP_NAME } },
            error: { code: "ok", message: "" },
        })
        expect([beyond.status, beyond.json]).toMatchObject([401, { error: { code: "scope_not_authorized" } }])
        expect([unknown.status, unknown.json]).toMatchObject([400, { error: { code: "invalid_params" } }])
        expect(videos.status).toBe(401)
        await sim.close()
    })

    it("pages the public videos by cursor and finds them by id", async () => {
        const sim = await build()
        const token = await connect(sim, "video.list")
        const call = (path: string, json: unknown) => sim.call("POST", path, { headers: bearer(token), json })
        const list = "/v2/video/list/?fields=id,view_count"

        const first = await call(list, { max_count: 1 })
        const second = await call(list, { max_count: 1, cursor: at(at(first.json, "data"), "cursor") })
        const query = await call("/v2/video/query/?fields=id", {
            filters: { video_ids: ["7000000000000001", "7000000000000002", "7000000000000004"] },
        })
        const tooMany = await call(list, { max_count: 21 })
        const noFields = await call("/v2/video/list/", {})

        expect(first.json).toMatchObject({
            data: { videos: [{ id: "7000000000000003", view_count: 5400 }], has_more: true },
        })
        expect(second.json).toMatchObject({ data: { videos: [{ id: "7000000000000001" }], has_more: false } })
        expect(at(query.json, "data")).toEqual({ videos: [{ id: "7000000000000001" }] })
        expect([tooMany.status, noFields.status]).toEqual([400, 400])
        await sim.close()
    })
})
