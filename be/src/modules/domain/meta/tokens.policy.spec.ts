import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import { META_SEED_COPY } from "./messages/meta.messages"
import { READY_STATE_ENTRY } from "./tokens.policy"
import { META_VENDOR } from "./vendor.policy"

const PAGE = "100900000000001"
const REDIRECT = "http://127.0.0.1:3000/callback"

const textAt = (value: unknown, key: string): string => {
    const found = isRecord(value) ? value[key] : undefined
    return typeof found === "string" ? found : ""
}

const SUBJECT: unique symbol = Symbol("meta.tokens.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const start = async (): Promise<SimulationHarness> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
}

describe("sign-in and tokens", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    afterEach(() => sim.close())

    const app = () => ({
        client_id: sim.settings.values.appId ?? "",
        client_secret: sim.settings.values.appSecret ?? "",
    })

    const signIn = async (allow: boolean) => {
        const opened = await sim.call("GET", "/v27.0/dialog/oauth", {
            query: {
                client_id: app().client_id,
                redirect_uri: REDIRECT,
                state: "s1",
                scope: "pages_show_list,pages_messaging",
            },
        })
        expect(opened.status).toBe(302)
        const screen = new URL(opened.headers.location ?? "")
        expect(screen.pathname).toBe("/meta/login")
        const { result } = await sim.act("sign-in", {
            requestId: screen.searchParams.get("request"),
            allow,
            profileId: "p-an",
        })
        return new URL(textAt(result, "redirectTo"))
    }

    it("exchanges a code for a user token, then a long one, then page tokens", async () => {
        const back = await signIn(true)
        expect(`${back.origin}${back.pathname}`).toBe(REDIRECT)
        expect(back.searchParams.get("state")).toBe("s1")
        const code = back.searchParams.get("code") ?? ""
        const query = { ...app(), redirect_uri: REDIRECT, code }
        const short = await sim.call("GET", "/oauth/access_token", { query })
        expect(short.json).toMatchObject({ token_type: "bearer", expires_in: 3600 })
        expect((await sim.call("GET", "/oauth/access_token", { query })).status).toBe(400)
        const long = await sim.call("GET", "/v27.0/oauth/access_token", {
            query: { ...app(), grant_type: "fb_exchange_token", fb_exchange_token: textAt(short.json, "access_token") },
        })
        expect(long.json).toMatchObject({ expires_in: 5184000 })
        const accounts = await sim.call("GET", "/me/accounts", {
            query: { access_token: textAt(long.json, "access_token") },
        })
        expect(accounts.json).toMatchObject({ data: [{ id: PAGE, name: META_SEED_COPY.pageName }] })
        const data = isRecord(accounts.json) && Array.isArray(accounts.json.data) ? accounts.json.data : []
        const pageToken = textAt(data[0], "access_token")
        const debug = await sim.call("GET", "/debug_token", {
            query: { input_token: pageToken, access_token: `${app().client_id}|${app().client_secret}` },
        })
        expect(debug.json).toMatchObject({
            data: { is_valid: true, type: "PAGE", profile_id: PAGE, scopes: ["pages_show_list", "pages_messaging"] },
        })
        // The token holds pages_messaging only: posting needs pages_manage_posts.
        const refused = await sim.call("POST", `/${PAGE}/feed`, { form: { access_token: pageToken, message: "a" } })
        expect(refused.json).toMatchObject({ error: { code: 200 } })
        await sim.setMode("expired")
        const dead = await sim.call("GET", "/debug_token", {
            query: { input_token: pageToken, access_token: `${app().client_id}|${app().client_secret}` },
        })
        expect(dead.json).toMatchObject({ data: { is_valid: false } })
    })
})

describe("refused sign-ins", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    afterEach(() => sim.close())

    const app = () => ({
        client_id: sim.settings.values.appId ?? "",
        client_secret: sim.settings.values.appSecret ?? "",
    })

    const signIn = async (allow: boolean) => {
        const opened = await sim.call("GET", "/v27.0/dialog/oauth", {
            query: {
                client_id: app().client_id,
                redirect_uri: REDIRECT,
                state: "s1",
                scope: "pages_show_list,pages_messaging",
            },
        })
        expect(opened.status).toBe(302)
        const screen = new URL(opened.headers.location ?? "")
        expect(screen.pathname).toBe("/meta/login")
        const { result } = await sim.act("sign-in", {
            requestId: screen.searchParams.get("request"),
            allow,
            profileId: "p-an",
        })
        return new URL(textAt(result, "redirectTo"))
    }

    it("returns access_denied when the person refuses, and refuses a wrong app", async () => {
        const back = await signIn(false)
        expect(back.searchParams.get("error")).toBe("access_denied")
        expect(back.searchParams.get("code")).toBeNull()
        const wrong = await sim.call("GET", "/dialog/oauth", { query: { client_id: "1", redirect_uri: REDIRECT } })
        expect(wrong.status).toBe(400)
        const script = await sim.call("GET", "/dialog/oauth", {
            query: { client_id: app().client_id, redirect_uri: "javascript:alert(1)" },
        })
        expect(script.status).toBe(400)
    })

    it("never accepts the placeholder of the ready token", async () => {
        const answer = await sim.call("GET", "/me", { query: { access_token: READY_STATE_ENTRY } })
        expect(answer.json).toMatchObject({ error: { code: 190 } })
    })
})
