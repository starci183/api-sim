import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.token.policy")
const REDIRECT = "http://127.0.0.1:3000/haravan/callback"

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

const at = (value: unknown, ...names: ReadonlyArray<string>): string => {
    const found = names.reduce<unknown>((part, name) => (isRecord(part) ? part[name] : undefined), value)
    return typeof found === "string" || typeof found === "number" ? String(found) : ""
}

const client = (sim: SimulationHarness) => ({
    client_id: sim.settings.values.appId ?? "",
    client_secret: sim.settings.values.appSecret ?? "",
})

const codeFor = async (sim: SimulationHarness, scope: string): Promise<string> => {
    const page = await sim.call("GET", "/connect/authorize", {
        query: {
            response_type: "code",
            client_id: sim.settings.values.appId ?? "",
            redirect_uri: REDIRECT,
            scope,
            state: "s-1",
        },
    })
    const screen = new URL(page.headers.location ?? "")
    expect([page.status, screen.pathname]).toEqual([302, "/haravan/permission"])
    const { result } = await sim.act("sign-in", { requestId: screen.searchParams.get("request"), allow: true })
    const back = new URL(at(result, "redirectTo"))
    expect(back.searchParams.get("state")).toBe("s-1")
    return back.searchParams.get("code") ?? ""
}

const exchange = (sim: SimulationHarness, code: string) =>
    sim.call("POST", "/connect/token", {
        form: { ...client(sim), grant_type: "authorization_code", code, redirect_uri: REDIRECT },
    })

/** The form that trades a renewal token for a new pair. */
const renewal = (sim: SimulationHarness, value: string): Record<string, string> =>
    Object.fromEntries([...Object.entries(client(sim)), ["grant_type", "refresh_token"], ["refresh_token", value]])

const bearer = (token: string) => ({ authorization: `Bearer ${token}` })

afterEach(stopSimulations)

describe("HARAVAN_ACCOUNT_ROUTES", () => {
    it("trades a code once for a token that holds only the scopes allowed", async () => {
        const sim = await build()
        const code = await codeFor(sim, "openid com.read_orders offline_access")
        const first = await exchange(sim, code)
        const second = await exchange(sim, code)
        const token = bearer(at(first.json, "access_token"))
        const orders = await sim.call("GET", "/com/orders.json", { headers: token })
        const products = await sim.call("GET", "/com/products.json", { headers: token })
        const me = await sim.call("GET", "/connect/userinfo", { headers: token })
        await sim.close()
        const [header, body, signature] = at(first.json, "id_token").split(".")
        expect(signature).toBe(
            createHmac("sha256", sim.settings.values.appSecret ?? "")
                .update(`${header}.${body}`)
                .digest("base64url"),
        )
        expect([at(first.json, "expires_in"), second.status, orders.status, products.status]).toEqual([
            "86400",
            400,
            200,
            403,
        ])
        expect(at(me.json, "orgid")).toBe("200000001")
    })

    it("gives a new pair for the refresh token and ends the old one", async () => {
        const sim = await build()
        const first = await exchange(sim, await codeFor(sim, "com.read_orders offline_access"))
        const form = renewal(sim, at(first.json, "refresh_token"))
        const next = await sim.call("POST", "/connect/token", { form })
        const reused = await sim.call("POST", "/connect/token", { form })
        const old = await sim.call("GET", "/com/orders.json", { headers: bearer(at(first.json, "access_token")) })
        await sim.call("POST", "/connect/revocation", {
            form: { ...client(sim), token: at(next.json, "access_token") },
        })
        const revoked = await sim.call("GET", "/com/orders.json", {
            headers: bearer(at(next.json, "access_token")),
        })
        await sim.close()
        expect([next.status, reused.status, old.status, revoked.status]).toEqual([200, 400, 401, 401])
    })

    it("lets an app refresh after its token expired", async () => {
        const sim = await build()
        const first = await exchange(sim, await codeFor(sim, "com.read_orders offline_access"))
        await sim.setMode("expired")
        const old = await sim.call("GET", "/com/orders.json", { headers: bearer(at(first.json, "access_token")) })
        const form = renewal(sim, at(first.json, "refresh_token"))
        const next = await sim.call("POST", "/connect/token", { form })
        await sim.close()
        expect([old.status, next.status]).toEqual([401, 200])
    })

    it("refuses a wrong client secret and sends a refusal back to the app", async () => {
        const sim = await build()
        const page = await sim.call("GET", "/connect/authorize", {
            query: { response_type: "code", client_id: sim.settings.values.appId ?? "", redirect_uri: REDIRECT },
        })
        const requestId = new URL(page.headers.location ?? "").searchParams.get("request")
        const { result } = await sim.act("sign-in", { requestId, allow: false })
        const bad = await sim.call("POST", "/connect/token", { form: { ...client(sim), client_secret: "no" } })
        await sim.close()
        expect(new URL(at(result, "redirectTo")).searchParams.get("error")).toBe("access_denied")
        expect([bad.status, at(bad.json, "error")]).toEqual([400, "invalid_client"])
    })
})
