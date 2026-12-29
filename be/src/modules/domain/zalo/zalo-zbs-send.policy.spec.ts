import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.zbs-send.policy")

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

const DATA = { customer_name: "An", date: "20/01/2026", code: "A1" }

/** A send that passes every check unless `change` says otherwise. */
const template = (sim: SimulationHarness, change: object = {}) =>
    sim.call("POST", "/message/template", {
        headers: signedIn(sim),
        json: { phone: "84900000001", template_id: "500001", template_data: DATA, tracking_id: "order-1", ...change },
    })

const errorsOf = async (sim: SimulationHarness, changes: ReadonlyArray<object>) => {
    const errors: Array<unknown> = []
    for (const change of changes) errors.push(at((await template(sim, change)).json, "error"))
    return errors
}

afterEach(stopSimulations)

describe("a template message to a phone", () => {
    it("fills the body, keeps the message and takes one from the quota", async () => {
        const sim = await build()

        const sent = await template(sim, { template_id: 500001 })

        const id = at(sim.state, "templateMessages", 0, "id")
        expect(sent.json).toMatchObject({
            error: 0,
            data: {
                msg_id: id,
                sent_time: String(Date.parse("2026-01-15T03:00:00.000Z")),
                quota: { dailyQuota: "500", remainingQuota: "499" },
            },
        })
        expect(at(sim.state, "templateMessages", 0)).toMatchObject({
            phone: "84900000001",
            profileId: "p-an",
            templateId: "500001",
            data: DATA,
            trackingId: "order-1",
            deliveredAt: null,
        })
        const text = String(at(sim.state, "templateMessages", 0, "text"))
        expect([text.includes("An"), text.includes("20/01/2026"), text.includes("<")]).toEqual([true, true, false])
        expect(at(sim.state, "remainingQuota")).toBe(499)
        await sim.close()
    })

    it("puts a value with dollar signs into the body as written", async () => {
        const sim = await build()

        await template(sim, { template_data: { ...DATA, customer_name: "A$$B$&C" } })

        expect(at(sim.state, "templateMessages", 0, "text")).toContain("A$$B$&C")
        await sim.close()
    })
})

describe("the checks of a template send", () => {
    it("refuses a phone not written 84 first, an unknown template and one not approved", async () => {
        const sim = await build()

        const errors = await errorsOf(sim, [
            { phone: "0900000001" },
            { phone: undefined },
            { template_id: "1" },
            { template_id: "500003" },
            { phone: "84999999999" },
        ])

        expect(errors).toEqual([-108, -108, -109, -131, -118])
        expect(at(sim.state, "templateMessages")).toEqual([])
        await sim.close()
    })

    it("needs a tracking id of at most 48 characters", async () => {
        const sim = await build()

        const errors = await errorsOf(sim, [
            { tracking_id: undefined },
            { tracking_id: "" },
            { tracking_id: "x".repeat(49) },
            { tracking_id: "x".repeat(48) },
        ])

        expect(errors).toEqual([-132, -132, -132, 0])
        await sim.close()
    })

    it("names a missing parameter and one too long or not a number", async () => {
        const sim = await build()
        const amount = (value: string | number) => ({
            template_id: "500002",
            template_data: { customer_name: "An", amount: value },
        })

        const missing = await template(sim, { template_data: { customer_name: "An", date: "", code: "c" } })
        const long = await template(sim, { template_data: { ...DATA, code: "x".repeat(31) } })
        const word = await template(sim, amount("12a"))
        const number = await template(sim, amount(120_000))

        expect(missing.json).toEqual({ error: -111, message: "Template data is missing: date" })
        expect(long.json).toEqual({ error: -132, message: "Invalid parameter: code" })
        expect(word.json).toEqual({ error: -132, message: "Invalid parameter: amount" })
        expect(number.json).toMatchObject({ error: 0 })
        await sim.close()
    })

    it("refuses a body that is no JSON", async () => {
        const sim = await build()

        const answer = await sim.call("POST", "/message/template", { headers: signedIn(sim), body: "{" })

        expect(answer.json).toEqual({ error: -132, message: "Invalid parameter" })
        await sim.close()
    })

    it("stops when the daily quota is used up", async () => {
        const sim = await build()
        Object.assign(Object(sim.state), { remainingQuota: 1 })

        const errors = await errorsOf(sim, [{}, {}])

        expect(errors).toEqual([0, -144])
        expect(at(sim.state, "remainingQuota")).toBe(0)
        await sim.close()
    })
})
