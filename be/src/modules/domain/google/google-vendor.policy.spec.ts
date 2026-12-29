import { createHash, createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_VENDOR } from "./google-vendor.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => GOOGLE_VENDOR }, ...simulationProviders(GOOGLE_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof GOOGLE_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const REDIRECT = "http://127.0.0.1:3000/google/callback"
const VERIFIER = "a-verifier-that-is-long-enough-for-pkce-0123456789"
const AUTH = "https://www.googleapis.com/auth/"
const ALL = ["openid", "email", "profile", `${AUTH}calendar`, `${AUTH}drive`, `${AUTH}spreadsheets`]
const CALENDAR = "/calendar/v3/calendars/primary/events"
const TAB = GOOGLE_MESSAGES.vi["seed.tab"] ?? ""

const authorizeQuery = (sim: SimulationHarness, scope: string, extra: Record<string, string> = {}) => ({
    client_id: sim.settings.values.clientId ?? "",
    redirect_uri: REDIRECT,
    response_type: "code",
    scope,
    state: "xyz",
    ...extra,
})

/** The sign-in page as far as the person's answer. */
const consent = async (sim: SimulationHarness, scopes: ReadonlyArray<string>, extra: Record<string, string> = {}) => {
    const page = await sim.call("GET", "/o/oauth2/v2/auth", {
        query: authorizeQuery(sim, scopes.join(" "), extra),
    })
    const screen = new URL(page.headers.location ?? "")
    expect([page.status, screen.pathname]).toEqual([302, "/google/consent"])
    const { result } = await sim.act("sign-in", {
        requestId: screen.searchParams.get("request"),
        allow: true,
        profileId: "p-an",
    })
    const back = new URL(String(at(result, "redirectTo")))
    expect(`${back.origin}${back.pathname}`).toBe(REDIRECT)
    expect(back.searchParams.get("state")).toBe("xyz")
    return back.searchParams.get("code") ?? ""
}

const tokenCall = (sim: SimulationHarness, form: Record<string, string>) =>
    sim.call("POST", "/token", {
        form: {
            client_id: sim.settings.values.clientId ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
            ...form,
        },
    })

const renew = (sim: SimulationHarness, value: string) => {
    const given = encodeURIComponent(value)
    const client = `client_id=${sim.settings.values.clientId ?? ""}&client_secret=${sim.settings.values.clientSecret ?? ""}`
    return sim.call("POST", "/token", {
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `grant_type=refresh_token&refresh_token=${given}&${client}`,
    })
}

const refresh = (sim: SimulationHarness, token: unknown) => renew(sim, String(at(token, "refresh_token")))

const exchange = (sim: SimulationHarness, code: string, extra: Record<string, string> = {}) =>
    tokenCall(sim, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, ...extra })

/** A signed-in app with every scope, offline. */
const signedIn = async (sim: SimulationHarness, scopes: ReadonlyArray<string> = ALL) => {
    const token = await exchange(sim, await consent(sim, scopes, { access_type: "offline" }))
    return {
        token: token.json,
        auth: { authorization: `Bearer ${String(at(token.json, "access_token"))}` },
    }
}

const event = (summary: string, hour = "10") => ({
    summary,
    start: { dateTime: `2026-02-01T${hour}:00:00+07:00` },
    end: { dateTime: `2026-02-01T${hour}:30:00+07:00` },
})

afterEach(stopSimulations)

describe("Google as an app uses it", () => {
    it("signs in with PKCE, books an event, and hears it through a watch", async () => {
        const sim = await build()
        const code = await consent(sim, ALL, {
            access_type: "offline",
            nonce: "n-1",
            code_challenge: createHash("sha256").update(VERIFIER).digest("base64url"),
            code_challenge_method: "S256",
        })

        const wrong = await exchange(sim, code, { code_verifier: "another-verifier" })
        const token = await exchange(sim, code, { code_verifier: VERIFIER })
        const spent = await exchange(sim, code, { code_verifier: VERIFIER })
        const auth = { authorization: `Bearer ${String(at(token.json, "access_token"))}` }
        const watched = await sim.call("POST", `${CALENDAR}/watch`, {
            headers: auth,
            json: { id: "channel-1", type: "web_hook", address: sim.webhookUrl, token: "mine" },
        })
        const made = await sim.call("POST", CALENDAR, { headers: auth, json: event("Khach A") })

        expect(wrong.json).toMatchObject({ error: "invalid_grant" })
        expect(spent.json).toMatchObject({ error: "invalid_grant" })
        expect(token.json).toMatchObject({ expires_in: 3599, token_type: "Bearer" })
        expect(at(token.json, "refresh_token")).toEqual(expect.stringMatching(/^1\/\/sim_[0-9a-f]{48}$/))
        const [head, claims, signature] = String(at(token.json, "id_token")).split(".")
        expect(signature).toBe(
            createHmac("sha256", sim.settings.values.clientSecret ?? "")
                .update(`${head}.${claims}`)
                .digest("base64url"),
        )
        await expect(new Response(Buffer.from(claims ?? "", "base64url")).json()).resolves.toMatchObject({
            email: "an@example.test",
            nonce: "n-1",
            aud: sim.settings.values.clientId,
        })
        expect(made.json).toMatchObject({ summary: "Khach A", start: { dateTime: "2026-02-01T10:00:00+07:00" } })
        expect(sim.received.map((hook) => hook.headers["x-goog-resource-state"])).toEqual(["sync", "exists"])
        expect(sim.received.map((hook) => hook.headers["x-goog-message-number"])).toEqual(["1", "2"])
        expect(sim.received[1]?.headers).toMatchObject({
            "x-goog-channel-id": "channel-1",
            "x-goog-channel-token": "mine",
            "x-goog-resource-id": at(watched.json, "resourceId"),
        })
        expect(sim.received[1]?.rawBody).toHaveLength(0)
        await sim.close()
    })
})

describe("Google as the person at the screen", () => {
    it("fires the watches from what the person does", async () => {
        const sim = await build()
        const { auth } = await signedIn(sim)
        for (const [path, id] of [
            [`${CALENDAR}/watch`, "cal"],
            ["/drive/v3/changes/watch?pageToken=0", "drv"],
        ] as const)
            await sim.call("POST", path, { headers: auth, json: { id, type: "web_hook", address: sim.webhookUrl } })
        const calendarId = "an@example.test"

        const made = await sim.act("events", {
            calendarId,
            summary: "By hand",
            start: "2026-02-03T08:00:00+07:00",
            end: "2026-02-03T09:00:00+07:00",
        })
        const removed = await sim.act("events-delete", { calendarId, eventId: at(made.result, "id") })
        const cell = await sim.act("cells", {
            spreadsheetId: "1Pbookings",
            tab: TAB,
            row: 2,
            column: 0,
            value: "x",
        })
        const file = await sim.act("files", { profileId: "p-an", name: "a.txt", text: "a" })
        const gone = await sim.act("files-delete", { fileId: at(file.result, "id") })

        for (const outcome of [made, removed, cell, file, gone]) expect(outcome.deliveryIds).toHaveLength(1)
        expect(sim.received).toHaveLength(7)
        const eventId = at(made.result, "id")
        await expect(sim.act("events", { calendarId, eventId, summary: "Back" })).rejects.toMatchObject({
            code: "GOOGLE_INPUT_INVALID",
        })
        await expect(sim.act("files-delete", { fileId: "nothing" })).rejects.toMatchObject({
            code: "GOOGLE_INPUT_INVALID",
        })
        await sim.close()
    })
})

describe("Google in the five modes", () => {
    it("sends a notice twice in duplicate mode, with the same message number", async () => {
        const sim = await build()
        const { auth } = await signedIn(sim)
        await sim.setMode("duplicate", { times: 1 })

        await sim.call("POST", `${CALENDAR}/watch`, {
            headers: auth,
            json: { id: "c", type: "web_hook", address: sim.webhookUrl },
        })

        expect(sim.received.map((hook) => hook.headers["x-goog-message-number"])).toEqual(["1", "1"])
        await sim.close()
    })

    it("keeps the event when it answers 500 after the work", async () => {
        const sim = await build()
        const { auth } = await signedIn(sim)
        await sim.setMode("error", { errorKind: "after", times: 1 })

        const failed = await sim.call("POST", CALENDAR, { headers: auth, json: { ...event("Kept"), id: "abcde" } })
        const retried = await sim.call("POST", CALENDAR, { headers: auth, json: { ...event("Kept"), id: "abcde" } })

        expect([failed.status, at(failed.json, "error", "errors", 0, "reason")]).toEqual([500, "backendError"])
        expect([retried.status, at(retried.json, "error", "errors", 0, "reason")]).toEqual([409, "duplicate"])
        await sim.close()
    })

    it("breaks the access token in mode expired, and a refresh repairs it", async () => {
        const sim = await build()
        const { token, auth } = await signedIn(sim)
        await sim.setMode("expired")

        const refused = await sim.call("GET", CALENDAR, { headers: auth })
        const next = await refresh(sim, token)
        const served = await sim.call("GET", CALENDAR, {
            headers: { authorization: `Bearer ${String(at(next.json, "access_token"))}` },
        })

        expect([refused.status, served.status]).toEqual([401, 200])
        await sim.close()
    })
})
