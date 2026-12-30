import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { redirectHmac } from "./sapo-oauth.policy"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.oauth.policy")
const REDIRECT = "http://127.0.0.1:3000/sapo/callback"

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

const at = (value: unknown, ...names: ReadonlyArray<string>): string => {
    const found = names.reduce<unknown>((part, name) => (isRecord(part) ? part[name] : undefined), value)
    return typeof found === "string" || typeof found === "number" ? String(found) : ""
}

const connect = async (sim: SimulationHarness, scope: string) => {
    const { clientId = "", clientSecret = "" } = sim.settings.values
    const page = await sim.call("GET", "/tiem-mau/admin/oauth/authorize", {
        query: { client_id: clientId, scope, redirect_uri: REDIRECT },
    })
    const screen = new URL(page.headers.location ?? "")
    expect([page.status, screen.pathname]).toEqual([302, "/sapo/permission"])
    const { result } = await sim.act("sign-in", { requestId: screen.searchParams.get("request"), allow: true })
    const back = new URL(at(result, "redirectTo"))
    const code = back.searchParams.get("code") ?? ""
    const form = { client_id: clientId, client_secret: clientSecret, code }
    const answer = await sim.call("POST", "/admin/oauth/access_token", { json: form })
    const reused = await sim.call("POST", "/admin/oauth/access_token", { form })
    return { back, token: at(answer.json, "access_token"), reused: reused.status, clientSecret }
}

afterEach(stopSimulations)

describe("SAPO_OAUTH_ROUTES", () => {
    it("redirects with the shop's address and an hmac over the other parameters", async () => {
        const sim = await build()
        const { back, clientSecret, reused } = await connect(sim, "read_orders")
        await sim.close()
        const signed = ["code", "store", "timestamp"]
            .map((name) => `${name}=${back.searchParams.get(name) ?? ""}`)
            .join("&")
        expect(back.searchParams.get("store")?.endsWith("/tiem-mau")).toBe(true)
        expect(back.searchParams.get("hmac")).toBe(createHmac("sha256", clientSecret).update(signed).digest("base64"))
        expect(reused).toBe(400)
    })

    it("sorts the parameters before it signs them", () => {
        expect(redirectHmac({ b: "2", a: "1" }, "s")).toBe(redirectHmac({ a: "1", b: "2" }, "s"))
    })

    it("gives a token that does only what its scopes allow and can be removed with the app", async () => {
        const sim = await build()
        const { token } = await connect(sim, "read_orders,write_customers")
        const headers = { "x-sapo-access-token": token }
        const orders = await sim.call("GET", "/admin/orders.json", { headers })
        const customers = await sim.call("GET", "/admin/customers.json", { headers })
        const products = await sim.call("GET", "/admin/products.json", { headers })
        const cancel = await sim.call("POST", "/admin/orders/450000001/cancel.json", { headers })
        await sim.act("uninstall", {})
        const after = await sim.call("GET", "/admin/orders.json", { headers })
        await sim.close()
        expect([orders.status, customers.status, products.status, cancel.status, after.status]).toEqual([
            200, 200, 403, 403, 401,
        ])
    })
})
