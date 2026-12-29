import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.zbs.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** Gives the vendor a living access token, and answers the header that carries it. */
const signedIn = (sim: SimulationHarness) => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-01-16T04:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return { access_token: "access-a" }
}

const get = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: signedIn(sim), query })

afterEach(stopSimulations)

describe("the status of a template message", () => {
    it("says sent until the phone has it, then delivered with the time", async () => {
        const sim = await build()
        Object.assign(Object(sim.state), { templateMessages: [{ id: "msg-1", deliveredAt: null }] })

        const sent = await get(sim, "/message/status", { message_id: "msg-1" })
        Object.assign(Object(at(sim.state, "templateMessages", 0)), { deliveredAt: "2026-01-15T03:00:00.000Z" })
        const delivered = await get(sim, "/message/status", { message_id: "msg-1" })

        expect(at(sent.json, "data", "status")).toBe(0)
        expect(at(delivered.json, "data")).toMatchObject({
            status: 1,
            delivery_time: String(Date.parse("2026-01-15T03:00:00.000Z")),
        })
        await sim.close()
    })

    it("refuses an unknown or missing message id", async () => {
        const sim = await build()

        const unknown = await get(sim, "/message/status", { message_id: "x" })
        const missing = await get(sim, "/message/status")

        expect([at(unknown.json, "error"), at(missing.json, "error")]).toEqual([-107, -107])
        await sim.close()
    })
})

describe("the daily quota", () => {
    it("answers what is left of the day's sends", async () => {
        const sim = await build()
        Object.assign(Object(sim.state), { remainingQuota: 12 })

        const quota = await get(sim, "/message/quota")

        expect(at(quota.json, "data")).toEqual({ dailyQuota: "500", remainingQuota: "12" })
        await sim.close()
    })
})

describe("the template list", () => {
    it("pages by offset and limit and counts all", async () => {
        const sim = await build()

        const page = await get(sim, "/template/all", { offset: "1", limit: "1" })
        const all = await get(sim, "/template/all", { limit: "100" })

        expect(page.json).toMatchObject({ data: [{ templateId: 500002 }], metadata: { total: 3 } })
        expect(at(all.json, "data")).toHaveLength(3)
        await sim.close()
    })

    it("filters by the status number", async () => {
        const sim = await build()

        const enabled = await get(sim, "/template/all", { status: "1" })
        const pending = await get(sim, "/template/all", { status: "2" })
        const rejected = await get(sim, "/template/all", { status: "3" })

        expect(enabled.json).toMatchObject({ metadata: { total: 2 } })
        expect(pending.json).toMatchObject({ data: [{ templateId: 500003, status: "PENDING_REVIEW" }] })
        expect(rejected.json).toMatchObject({ data: [], metadata: { total: 0 } })
        await sim.close()
    })

    it("refuses an offset or limit outside its range", async () => {
        const sim = await build()
        const queries: ReadonlyArray<Record<string, string>> = [
            { offset: "-1" },
            { offset: "a" },
            { limit: "0" },
            { limit: "101" },
            { limit: "1.5" },
        ]

        for (const query of queries)
            expect((await get(sim, "/template/all", query)).json).toMatchObject({ error: -132 })
        await sim.close()
    })
})

describe("one template", () => {
    it("lists its parameters", async () => {
        const sim = await build()

        const one = await get(sim, "/template/info/v2", { template_id: "500002" })

        expect(at(one.json, "data", "listParams")).toEqual([
            { name: "customer_name", require: true, type: "STRING", maxLength: 30, minLength: 1, acceptNull: false },
            { name: "amount", require: true, type: "CURRENCY", maxLength: 30, minLength: 1, acceptNull: false },
        ])
        await sim.close()
    })

    it("refuses an unknown template", async () => {
        const sim = await build()

        const answer = await get(sim, "/template/info/v2", { template_id: "1" })

        expect(answer.json).toMatchObject({ error: -109 })
        await sim.close()
    })
})
