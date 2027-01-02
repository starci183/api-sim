import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { zaloListedId, zaloUserId } from "./zalo-secret.policy"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.recent.policy")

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

const AN = zaloUserId("oa", "p-an", "tiem-mau")
const BINH = zaloUserId("oa", "p-binh", "tiem-mau")
const RECENT = "/v2.0/oa/listrecentchat"
const ONE = "/v2.0/oa/conversation"

const list = (sim: SimulationHarness, path: string, data: string) =>
    sim.call("GET", path, { headers: signedIn(sim), query: { data } })

const page = async (sim: SimulationHarness, offset = 0, count = 10): Promise<unknown> =>
    at((await list(sim, RECENT, JSON.stringify({ offset, count }))).json, "data")

/** An and Binh write, then the app answers An; each a minute after the other. */
const talk = async (sim: SimulationHarness): Promise<void> => {
    await sim.act("messages", { profileId: "p-an", text: "one" })
    await sim.forward(60_000)
    await sim.act("messages", { profileId: "p-binh", text: "two" })
    await sim.forward(60_000)
    const body = { recipient: { user_id: AN }, message: { text: "three" } }
    await sim.call("POST", "/v3.0/oa/message/cs", { headers: signedIn(sim), json: body })
}

afterEach(stopSimulations)

describe("the recent messages of the account", () => {
    it("holds every chat and both ways, the newest first", async () => {
        const sim = await build()
        await talk(sim)

        const rows = await page(sim, 0, 3)

        expect(rows).toMatchObject([
            { src: 0, type: "text", message: "three", from_id: "4000000000000000001", to_id: AN },
            { src: 1, type: "text", message: "two", from_id: BINH, to_id: "4000000000000000001" },
            { src: 1, type: "text", message: "one", from_id: AN, from_display_name: SEED_NAMES["p-an"] },
        ])
        expect(Number(at(rows, 0, "time")) - Number(at(rows, 1, "time"))).toBe(60_000)
        await sim.close()
    })

    it("turns its pages by offset and ends with an empty one", async () => {
        const sim = await build()
        await talk(sim)

        expect(await page(sim, 1, 1)).toMatchObject([{ message: "two" }])
        const last = await list(sim, RECENT, '{"offset":500,"count":10}')

        expect(last.json).toEqual({ data: [], error: 0, message: "Success" })
        await sim.close()
    })

    it("names each kind of message with the fields that come with it", async () => {
        const sim = await build()
        for (const kind of ["image", "sticker", "location", "file"]) {
            await sim.act("messages", { profileId: "p-an", kind })
            await sim.forward(1000)
        }

        expect(await page(sim, 0, 4)).toMatchObject([
            { type: "link", links: [expect.stringContaining("http")] },
            { type: "location", location: expect.stringContaining("longitude") },
            { type: "sticker", url: expect.stringContaining("http") },
            { type: "photo", url: expect.stringContaining("http"), thumb: expect.stringContaining("http") },
        ])
        await sim.close()
    })

    it("shares the id of the webhook, or keeps one of its own when told so", async () => {
        const sim = await build()
        const { result } = await sim.act("messages", { profileId: "p-an", text: "one" })
        const id = String(at(result, "id"))

        expect(at(await page(sim), 0, "message_id")).toBe(id)
        await sim.configure({ listSharesMessageId: "false" })
        const other = at(await page(sim), 0, "message_id")

        expect(other).toBe(zaloListedId(id))
        expect(other).not.toBe(id)
        expect(other).toHaveLength(id.length)
        await sim.close()
    })

    it("refuses with HTTP 200 and the code of Zalo", async () => {
        const sim = await build()
        const ask = async (data: string) => at((await list(sim, RECENT, data)).json, "error")
        const wrong = await sim.call("GET", RECENT, { headers: { access_token: "nope" } })

        expect(wrong).toMatchObject({ status: 200, json: { error: -216 } })
        expect(await ask('{"offset":0}')).toBe(-201)
        expect(await ask('{"offset":0,"count":11}')).toBe(-210)
        await sim.configure({ listTooFast: "true" })
        expect(await ask('{"offset":0,"count":10}')).toBe(-32)
        await sim.close()
    })
})

describe("the messages with one customer", () => {
    it("holds that customer alone, named by text or by number", async () => {
        const sim = await build()
        await talk(sim)

        const text = await list(sim, ONE, `{"user_id":"${BINH}","offset":0,"count":10}`)
        const number = await list(sim, ONE, `{"user_id":${BINH},"offset":0,"count":10}`)

        expect(text.json).toMatchObject({ data: [{ message: "two", from_id: BINH }], error: 0 })
        expect(number.json).toEqual(text.json)
        await sim.close()
    })

    it("refuses a customer nobody knows", async () => {
        const sim = await build()
        const answer = await list(sim, ONE, '{"user_id":"1","offset":0,"count":10}')

        expect(answer).toMatchObject({ status: 200, json: { error: -201 } })
        await sim.close()
    })
})
