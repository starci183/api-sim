import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord, readJson } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
}

const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const bearer = (sim: SimulationHarness, token = sim.settings.values.accessToken ?? "") => ({
    authorization: `Bearer ${token}`,
})

const get = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: bearer(sim), query })

const hmac = (secret: string, body: Buffer): string => createHmac("sha256", secret).update(body).digest("base64")

const names = (value: unknown, list: string): Array<unknown> => {
    const items = at(value, list)
    return Array.isArray(items) ? items.map((item) => at(item, "name")) : []
}

afterEach(stopSimulations)

describe("HARAVAN_VENDOR", () => {
    it("answers the shop and its orders to the private token, newest first", async () => {
        const sim = await build()
        const shop = await get(sim, "/com/shop.json")
        const orders = await get(sim, "/com/orders.json")
        const count = await get(sim, "/com/orders/count.json", { financial_status: "paid" })
        await sim.close()
        expect([shop.status, at(shop.json, "shop", "id")]).toEqual([200, 200_000_001])
        expect(names(orders.json, "orders")).toEqual(["#100002", "#100001"])
        expect(at(count.json, "count")).toBe(1)
    })

    it("refuses a call without the token and answers unknown paths in its own shape", async () => {
        const sim = await build()
        const none = await sim.call("GET", "/com/orders.json")
        const wrong = await sim.call("GET", "/com/orders.json", { headers: bearer(sim, "sim_hrv_wrong") })
        const unknown = await get(sim, "/com/themes.json")
        const missing = await get(sim, "/com/orders/1.json")
        await sim.close()
        expect([none.status, wrong.status]).toEqual([401, 401])
        expect([unknown.status, missing.status]).toEqual([404, 404])
        expect(at(missing.json, "errors", "base")).toEqual(["Not Found"])
    })

    it("cuts a list to the page, the ids and the fields asked for", async () => {
        const sim = await build()
        const second = await get(sim, "/com/orders.json", { limit: "1", page: "2", fields: "id,name" })
        const later = await get(sim, "/com/orders.json", { since_id: "1900000001" })
        const found = await get(sim, "/com/customers/search.json", { query: "binh@" })
        const variants = await get(sim, "/com/products/1000000001/variants.json")
        await sim.close()
        expect(at(second.json, "orders")).toEqual([{ id: 1_900_000_001, name: "#100001" }])
        expect(names(later.json, "orders")).toEqual(["#100002"])
        expect(at(found.json, "customers", 0, "email")).toBe("binh@example.test")
        expect(at(variants.json, "variants", 0, "sku")).toBe("COC-X")
    })

    it("counts calls against a bucket of eighty that leaks four a second", async () => {
        const sim = await build()
        const first = await get(sim, "/com/shop.json")
        const many = await Promise.all(Array.from({ length: 79 }, () => get(sim, "/com/shop.json")))
        const over = await get(sim, "/com/shop.json")
        await sim.forward(1000)
        const later = await get(sim, "/com/shop.json")
        await sim.close()
        expect(first.headers["x-haravan-api-call-limit"]).toBe("1/80")
        expect(many.every(({ status }) => status === 200)).toBe(true)
        expect([over.status, over.headers["retry-after"]]).toEqual([429, "2.0"])
        expect(later.status).toBe(200)
    })
})

describe("HARAVAN_VENDOR orders and notices", () => {
    it("sends a signed order notice for a web order and takes the goods", async () => {
        const sim = await build()
        const { result } = await sim.act("web-order", { profileId: "p-chi", quantity: 2 })
        const variants = await get(sim, "/com/products/1000000001/variants.json")
        await sim.close()
        const topics = sim.received.map(({ headers }) => headers["x-haravan-topic"])
        const order = sim.received[1]
        expect(topics).toEqual(["customers/create", "orders/create"])
        expect(order?.headers["x-haravan-org-id"]).toBe("200000001")
        expect(order?.headers["x-haravan-hmacsha256"]).toBe(
            hmac(sim.settings.values.webhookSecret ?? "", order?.rawBody ?? Buffer.alloc(0)),
        )
        expect(readJson(order?.body ?? "{}")).toMatchObject({ id: at(result, "id"), total_price: 320_000 })
        expect(at(variants.json, "variants", 0, "inventory_quantity")).toBe(22)
    })

    it("records a counter sale as a paid order of source pos without a customer", async () => {
        const sim = await build()
        const { result } = await sim.act("pos-sale", {})
        await sim.close()
        expect([at(result, "source_name"), at(result, "financial_status"), at(result, "customer")]).toEqual([
            "pos",
            "paid",
            null,
        ])
        expect(sim.received.map(({ headers }) => headers["x-haravan-topic"])).toEqual([
            "orders/create",
            "orders/paid",
            "orders/fulfilled",
        ])
    })

    it("confirms, pays and cancels an order, and refuses a second cancel", async () => {
        const sim = await build()
        const path = "/com/orders/1900000001"
        const confirmed = await sim.call("POST", `${path}/confirm.json`, { headers: bearer(sim) })
        await sim.act("payment", { orderId: 1_900_000_001 })
        const cancelled = await sim.call("POST", `${path}/cancel.json`, {
            headers: bearer(sim),
            json: { reason: "customer", restock: true },
        })
        const again = await sim.call("POST", `${path}/cancel.json`, { headers: bearer(sim), json: {} })
        const closed = await sim.call("POST", `${path}/close.json`, { headers: bearer(sim) })
        const noted = await sim.call("PUT", `${path}.json`, {
            headers: bearer(sim),
            json: { order: { note: "call back" } },
        })
        await sim.close()
        expect(at(confirmed.json, "order", "confirmed_status")).toBe("confirmed")
        expect([at(cancelled.json, "order", "cancel_reason"), again.status]).toEqual(["customer", 422])
        expect(at(closed.json, "order", "closed_status")).toBe("closed")
        expect(at(noted.json, "order", "note")).toBe("call back")
        expect(sim.received.map(({ headers }) => headers["x-haravan-topic"])).toEqual([
            "orders/updated",
            "orders/paid",
            "orders/updated",
            "orders/cancelled",
            "orders/updated",
            "orders/updated",
        ])
    })

    it("sends staff changes of a customer and a price", async () => {
        const sim = await build()
        await sim.act("customer", { profileId: "p-an", note: "quen" })
        await sim.act("product", { variantId: 1_200_000_001, price: 155_000 })
        await sim.act("ship", { orderId: 1_900_000_001 })
        await sim.close()
        expect(sim.received.map(({ headers }) => headers["x-haravan-topic"])).toEqual([
            "customers/update",
            "products/update",
            "orders/fulfilled",
        ])
    })
})

describe("HARAVAN_VENDOR behaviour", () => {
    it("retries a notice the app does not answer with 200", async () => {
        const sim = await build()
        sim.reply(500)
        await sim.act("payment", { orderId: 1_900_000_001 })
        const before = sim.received.length
        sim.reply(200)
        await sim.forward(60_000)
        await sim.close()
        expect([before, sim.received.length]).toEqual([2, 4])
    })

    it("plays the five modes on the order list", async () => {
        const sim = await build()
        await sim.setMode("error")
        const failed = await get(sim, "/com/orders.json")
        await sim.setMode("duplicate")
        await sim.act("confirm", { orderId: 1_900_000_001 })
        await sim.setMode("expired")
        const expired = await get(sim, "/com/orders.json")
        await sim.setMode("normal")
        const back = await get(sim, "/com/orders.json")
        await sim.close()
        expect([failed.status, expired.status, back.status]).toEqual([500, 401, 200])
        expect(sim.received).toHaveLength(2)
    })

    it("masks the token and the secrets in the log", async () => {
        const sim = await build()
        await get(sim, "/com/shop.json")
        await sim.act("payment", { orderId: 1_900_000_001 })
        const log = JSON.stringify(await sim.log())
        await sim.close()
        expect(log).not.toContain(sim.settings.values.accessToken)
        expect(log).not.toContain(sim.settings.values.webhookSecret)
    })
})
