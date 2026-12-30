import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2")

const simulation = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

type Simulation = Awaited<ReturnType<typeof simulation>>

const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** One call with the token, a second after the last so that the limit is not met. */
const get = async (sim: Simulation, path: string, query: Record<string, string> = {}) => {
    await sim.forward(1000)
    return sim.call("GET", path, {
        headers: { authorization: `Bearer ${sim.settings.values.apiToken}` },
        query,
    })
}

afterEach(stopSimulations)

describe("SePay API v2", () => {
    it("lists transactions with UUIDs and whole amounts, twenty a page", async () => {
        const sim = await simulation()

        const listed = await get(sim, "/v2/transactions", { per_page: "2" })
        const id = String(at(listed.json, "data", 0, "id"))
        const one = await get(sim, `/v2/transactions/${id}`, { timestamp_format: "iso8601" })

        expect(listed.json).toMatchObject({ status: "success", meta: { pagination: { per_page: 2, has_more: true } } })
        expect(id).toMatch(/^[0-9a-f-]{36}$/)
        expect(Number.isInteger(at(listed.json, "data", 0, "amount_in"))).toBe(true)
        expect(at(one.json, "data", "id")).toBe(id)
        expect(at(one.json, "data", "transaction_date")).toMatch(/T\d\d:\d\d:\d\d\+07:00$/)
        await sim.close()
    })

    it("answers only what came after since_id, oldest first when asked", async () => {
        const sim = await simulation()
        const all = await get(sim, "/v2/transactions", { transaction_date_sort: "asc" })
        const first = String(at(all.json, "data", 0, "id"))
        const total = Number(at(all.json, "meta", "pagination", "total"))

        const later = await get(sim, "/v2/transactions", { since_id: first, fields: "id,amount_in" })
        const unknown = await get(sim, "/v2/transactions", { since_id: "00000000-0000-0000-0000-000000000000" })

        expect(at(later.json, "meta", "pagination", "total")).toBe(total - 1)
        expect(JSON.stringify(at(later.json, "data", 0))).toMatch(/^\{"id":"[0-9a-f-]{36}","amount_in":\d+\}$/)
        expect(at(unknown.json, "data")).toEqual([])
        await sim.close()
    })

    it("filters by direction, amount and words", async () => {
        const sim = await simulation()
        await sim.act("transfers", { amount: 777_000, content: "DH9911 coc" })

        const found = await get(sim, "/v2/transactions", {
            q: "dh9911",
            transfer_type: "in",
            amount_in_min: "777000",
            amount_in_max: "777000",
        })
        const none = await get(sim, "/v2/transactions", { q: "dh9911", transfer_type: "out" })

        expect(at(found.json, "data")).toEqual([expect.objectContaining({ amount_in: 777_000, webhook_success: 1 })])
        expect(at(none.json, "data")).toEqual([])
        await sim.close()
    })
})

describe("the accounts and refusals of SePay API v2", () => {
    it("shows the bank accounts, and one by its UUID", async () => {
        const sim = await simulation()

        const listed = await get(sim, "/v2/bank-accounts", { accumulated_sort: "desc" })
        const id = String(at(listed.json, "data", 0, "id"))
        const one = await get(sim, `/v2/bank-accounts/${id}`)

        expect(at(listed.json, "data", 0)).toMatchObject({ active: 1, connection_type: "api" })
        expect(Number.isInteger(at(one.json, "data", "accumulated"))).toBe(true)
        expect(at(one.json, "data", "id")).toBe(id)
        await sim.close()
    })

    it("uses real statuses for a missing token, a v1 id, a wrong query and an unknown path", async () => {
        const sim = await simulation()

        const anonymous = await sim.call("GET", "/v2/transactions")
        const numeric = await get(sim, "/v2/transactions/1")
        const wrong = await get(sim, "/v2/transactions", { per_page: "500" })
        const unknown = await get(sim, "/v2/nothing/here")

        expect([anonymous.status, numeric.status, wrong.status, unknown.status]).toEqual([401, 404, 422, 404])
        expect(anonymous.json).toMatchObject({ error_code: "unauthorized" })
        await sim.close()
    })

    it("limits to three calls a second, and answers the fault modes in v2's shape", async () => {
        const sim = await simulation()
        const bare = () => sim.call("GET", "/v2/bank-accounts")

        await sim.forward(1000)
        const statuses = [await bare(), await bare(), await bare(), await bare()].map((answer) => answer.status)
        await sim.setMode("error", { times: 1 })
        const failed = await get(sim, "/v2/bank-accounts")
        await sim.setMode("expired")
        const expired = await get(sim, "/v2/bank-accounts")

        expect(statuses).toEqual([401, 401, 401, 429])
        expect(failed.json).toMatchObject({ status: "error", error_code: "server_error" })
        expect(expired.json).toMatchObject({ status: "error", error_code: "unauthorized" })
        await sim.close()
    })
})
