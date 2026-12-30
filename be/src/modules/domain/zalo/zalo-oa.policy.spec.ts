import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_MESSAGES } from "./messages/zalo.messages"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.oa.policy")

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

const USER = zaloUserId("oa", "p-an", "tiem-mau")

const get = (sim: SimulationHarness, path: string, data?: string) =>
    sim.call("GET", path, { headers: signedIn(sim), ...(data === undefined ? {} : { query: { data } }) })

afterEach(stopSimulations)

describe("the Zalo account", () => {
    it("counts only the customers who follow", async () => {
        const sim = await build()
        await sim.act("follow", { profileId: "p-binh" })
        await sim.act("follow", { profileId: "p-an", following: false })

        const oa = await get(sim, "/v2.0/oa/getoa")

        expect(oa.json).toMatchObject({
            data: { oa_id: "4000000000000000001", name: ZALO_MESSAGES.vi["seed.oaName"], num_follower: 1 },
        })
        await sim.close()
    })
})

describe("the Zalo customer detail", () => {
    it("names the customer and the day in Vietnam they last wrote", async () => {
        const sim = await build()
        // 17:30 UTC is already the next day in Vietnam
        await sim.forward(14.5 * 3_600_000)
        await sim.act("messages", { profileId: "p-an", text: "hi" })

        const detail = await get(sim, "/v3.0/oa/user/detail", JSON.stringify({ user_id: USER }))

        expect(detail.json).toMatchObject({
            data: {
                user_id: USER,
                user_id_by_app: zaloUserId("app", "p-an", "tiem-mau"),
                display_name: SEED_NAMES["p-an"],
                user_is_follower: true,
                user_last_interaction_date: "16/01/2026",
            },
        })
        await sim.close()
    })

    it("leaves the day out for a customer who never wrote", async () => {
        const sim = await build()
        await sim.act("follow", { profileId: "p-binh", following: false })
        const query = JSON.stringify({ user_id: zaloUserId("oa", "p-binh", "tiem-mau") })

        const detail = await get(sim, "/v3.0/oa/user/detail", query)

        expect(at(detail.json, "data", "user_is_follower")).toBe(false)
        expect(at(detail.json, "data")).not.toHaveProperty("user_last_interaction_date")
        await sim.close()
    })

    it("refuses an unknown user, broken data and no data", async () => {
        const sim = await build()

        const answers = [
            await get(sim, "/v3.0/oa/user/detail", JSON.stringify({ user_id: "1" })),
            await get(sim, "/v3.0/oa/user/detail", "x"),
            await get(sim, "/v3.0/oa/user/detail"),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([-201, -201, -201])
        await sim.close()
    })
})

describe("the Zalo follower lists", () => {
    it("answers both lists under their own name", async () => {
        const sim = await build()

        const newer = await get(sim, "/v3.0/oa/user/getlist")
        const older = await get(sim, "/v2.0/oa/getfollowers")

        expect(at(newer.json, "data")).toEqual({ total: 1, count: 1, offset: 0, users: [{ user_id: USER }] })
        expect(at(older.json, "data")).toEqual({ total: 1, count: 1, offset: 0, followers: [{ user_id: USER }] })
        await sim.close()
    })

    it("pages by offset and count", async () => {
        const sim = await build()
        await sim.act("follow", { profileId: "p-binh" })
        const list = (data: object) => get(sim, "/v3.0/oa/user/getlist", JSON.stringify(data))

        const second = await list({ offset: 1, count: 1 })
        const past = await list({ offset: 2 })

        expect(at(second.json, "data")).toEqual({
            total: 2,
            count: 1,
            offset: 1,
            users: [{ user_id: zaloUserId("oa", "p-binh", "tiem-mau") }],
        })
        expect(at(past.json, "data")).toEqual({ total: 2, count: 0, offset: 2, users: [] })
        await sim.close()
    })

    it("refuses a count over fifty and broken data", async () => {
        const sim = await build()

        const answers = [
            await get(sim, "/v3.0/oa/user/getlist", '{"count":51}'),
            await get(sim, "/v2.0/oa/getfollowers", "{"),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([-201, -201])
        await sim.close()
    })
})
