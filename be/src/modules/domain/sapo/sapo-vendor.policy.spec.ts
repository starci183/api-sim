import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SAPO_VENDOR } from "./sapo-vendor.policy"

const SUBJECT: unique symbol = Symbol("sapo.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SAPO_VENDOR }, ...simulationProviders(SAPO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SAPO_VENDOR>(SUBJECT))
}

const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const basic = (sim: SimulationHarness, secret = sim.settings.values.apiSecret ?? "") => ({
    authorization: `Basic ${Buffer.from(`${sim.settings.values.apiKey ?? ""}:${secret}`).toString("base64")}`,
})

const get = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: basic(sim), query })

const hook = (sim: SimulationHarness, topic: string, address = `${sim.webhookUrl}/${topic}`) =>
    sim.call("POST", "/admin/webhooks.json", {
        headers: basic(sim),
        json: { webhook: { topic, address, format: "json" } },
    })

const names = (json: unknown): Array<unknown> => {
    const orders = at(json, "orders")
    return Array.isArray(orders) ? orders.map((order) => at(order, "name")) : []
}

afterEach(stopSimulations)

describe("SAPO_VENDOR", () => {
    it("lists open orders by default and every order with status any, also below the shop's address", async () => {
        const sim = await build()
        const open = await get(sim, "/admin/orders.json")
        const all = await get(sim, "/tiem-mau/admin/orders.json", { status: "any" })
        const count = await get(sim, "/admin/orders/count.json", { status: "any", financial_status: "unpaid" })
        const elsewhere = await get(sim, "/s-other/admin/orders.json")
        const store = await get(sim, "/admin/store.json")
        await sim.close()
        expect(names(open.json)).toEqual(["#1101"])
        expect(names(all.json)).toEqual(["#1102", "#1101"])
        expect([at(count.json, "count"), elsewhere.status, at(store.json, "store", "id")]).toEqual([
            1, 404, 300_000_001,
        ])
        expect(at(open.json, "orders", 0, "total_price")).toBe("320000.00")
    })

    it("refuses a wrong secret, an unknown path and a second cancel", async () => {
        const sim = await build()
        const wrong = await sim.call("GET", "/admin/orders.json", { headers: basic(sim, "no") })
        const unknown = await get(sim, "/admin/themes.json")
        const path = "/admin/orders/450000001"
        const cancelled = await sim.call("POST", `${path}/cancel.json`, { headers: basic(sim) })
        const again = await sim.call("POST", `${path}/cancel.json`, { headers: basic(sim), json: {} })
        const closed = await sim.call("POST", `${path}/close.json`, { headers: basic(sim) })
        await sim.close()
        expect([wrong.status, unknown.status]).toEqual([401, 404])
        expect([at(cancelled.json, "order", "cancel_reason"), again.status, closed.status]).toEqual(["other", 422, 422])
    })
})

describe("SAPO_VENDOR webhooks", () => {
    it("sends a notice to the address each webhook of the topic names, unsigned", async () => {
        const sim = await build()
        const made = await hook(sim, "orders/create")
        await sim.act("web-order", { profileId: "p-chi" })
        await sim.close()
        expect([made.status, at(made.json, "webhook", "topic")]).toEqual([201, "orders/create"])
        expect(sim.received.map(({ path }) => path)).toEqual(["/webhook/orders/create"])
        expect(sim.received[0]?.headers).not.toHaveProperty("x-sapo-hmac-sha256")
    })

    it("signs with the api secret only when the switch is on", async () => {
        const sim = await build()
        await sim.configure({ signWebhooks: "true" })
        await hook(sim, "orders/cancelled")
        await sim.act("cancel", { orderId: 450_000_001 })
        await sim.close()
        const [notice] = sim.received
        expect(notice?.headers["x-sapo-topic"]).toBe("orders/cancelled")
        expect(notice?.headers["x-sapo-hmac-sha256"]).toBe(
            createHmac("sha256", sim.settings.values.apiSecret ?? "")
                .update(notice?.rawBody ?? Buffer.alloc(0))
                .digest("base64"),
        )
    })

    it("refuses a webhook without topic or address, and lists, changes and deletes one", async () => {
        const sim = await build()
        const bare = await sim.call("POST", "/admin/webhooks.json", { headers: basic(sim), json: { webhook: {} } })
        const strange = await hook(sim, "themes/create")
        const xml = await sim.call("POST", "/admin/webhooks.json", {
            headers: basic(sim),
            json: { webhook: { topic: "orders/create", address: sim.webhookUrl, format: "xml" } },
        })
        const made = await hook(sim, "orders/create")
        const path = `/admin/webhooks/${String(at(made.json, "webhook", "id"))}.json`
        const changed = await sim.call("PUT", path, {
            headers: basic(sim),
            json: { webhook: { topic: "orders/paid" } },
        })
        const listed = await get(sim, "/admin/webhooks.json", { topic: "orders/paid" })
        const count = await get(sim, "/admin/webhooks/count.json")
        const gone = await sim.call("DELETE", path, { headers: basic(sim) })
        const after = await get(sim, path)
        await sim.close()
        expect([bare.status, at(bare.json, "errors", "topic", 0)]).toEqual([422, "can't be blank"])
        expect([strange.status, xml.status, changed.status]).toEqual([422, 422, 200])
        expect([at(listed.json, "webhooks", 0, "topic"), at(count.json, "count")]).toEqual(["orders/paid", 1])
        expect([gone.json, after.status]).toEqual([{}, 404])
    })
})

describe("SAPO_VENDOR actions and behaviour", () => {
    it("puts a counter sale among the orders as closed, paid and sent, with its three notices", async () => {
        const sim = await build()
        await hook(sim, "orders/create")
        await hook(sim, "orders/paid")
        await hook(sim, "orders/fulfilled")
        const { result } = await sim.act("pos-sale", {})
        const open = await get(sim, "/admin/orders.json")
        await sim.close()
        expect([at(result, "status"), at(result, "financial_status"), at(result, "source_name")]).toEqual([
            "closed",
            "paid",
            "pos",
        ])
        expect(names(open.json)).toEqual(["#1101"])
        expect(sim.received).toHaveLength(3)
    })

    it("records the movement of a payment and sends the goods", async () => {
        const sim = await build()
        await hook(sim, "order_transactions/create")
        await sim.act("payment", { orderId: 450_000_001 })
        await sim.act("ship", { orderId: 450_000_001 })
        const moves = await get(sim, "/admin/orders/450000001/transactions.json")
        const sent = await get(sim, "/admin/orders.json", { fulfillment_status: "fulfilled" })
        await sim.close()
        expect([at(moves.json, "transactions", 0, "amount"), at(moves.json, "transactions", 0, "kind")]).toEqual([
            "320000.00",
            "capture",
        ])
        expect(names(sent.json)).toEqual(["#1101"])
        expect(sim.received).toHaveLength(1)
    })

    it("makes and changes a customer by a call, which needs a name or an email", async () => {
        const sim = await build()
        await hook(sim, "customers/create")
        const post = (customer: object) =>
            sim.call("POST", "/admin/customers.json", { headers: basic(sim), json: { customer } })
        const empty = await post({ phone: "+84900000009" })
        const made = await post({ first_name: "Mai" })
        const id = String(at(made.json, "customer", "id"))
        const changed = await sim.call("PUT", `/admin/customers/${id}.json`, {
            headers: basic(sim),
            json: { customer: { note: "quen" } },
        })
        await sim.close()
        expect([empty.status, made.status, at(changed.json, "customer", "note")]).toEqual([422, 201, "quen"])
        expect(at(changed.json, "customer", "first_name")).toBe("Mai")
        expect(sim.received).toHaveLength(1)
    })

    it("does not retry, and refuses every call while the mode is expired", async () => {
        const sim = await build()
        await hook(sim, "orders/cancelled")
        sim.reply(500)
        await sim.act("cancel", { orderId: 450_000_001 })
        await sim.forward(3_600_000)
        await sim.setMode("expired")
        const expired = await get(sim, "/admin/orders.json")
        await sim.setMode("normal")
        await sim.setMode("error")
        const failed = await get(sim, "/admin/orders.json")
        await sim.close()
        expect([sim.received.length, expired.status, failed.status]).toEqual([1, 401, 500])
    })

    it("keeps the key's secret out of the log", async () => {
        const sim = await build()
        await get(sim, "/admin/store.json")
        const log = JSON.stringify(await sim.log())
        await sim.close()
        expect(log).not.toContain(sim.settings.values.apiSecret)
        expect(log).not.toContain(basic(sim).authorization.slice(6))
    })
})
