import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { tripAuthorization } from "./trip-auth.policy"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.message.policy")

const DAY_MS = 86_400_000

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRIP_VENDOR }, ...simulationProviders(TRIP_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRIP_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const headersOf = (sim: SimulationHarness) => {
    const { partnerCode = "", accountName = "", accountPassword = "" } = sim.settings.values
    return { code: partnerCode, authorization: tripAuthorization(accountName, accountPassword) }
}

const post = (sim: SimulationHarness, path: string, json: object) =>
    sim.call("POST", path, { headers: headersOf(sim), json })

const lastBody = (sim: SimulationHarness): unknown => {
    try {
        const value: unknown = JSON.parse(sim.received.at(-1)?.body ?? "null")
        return value
    } catch (error) {
        return error
    }
}

const reply = (sim: SimulationHarness, chatGroupId: unknown, text: string) =>
    post(sim, "/static/im/v2/sendHotelInstantMessage", {
        languageCode: "en-US",
        chatGroup: { hotelCode: "SIM-H1", chatGroupId },
        sender: { accountName: "frontdesk.sim" },
        instantMessage: { type: 0, content: { text } },
    })

const SEND = "/static/im/v2/sendHotelInstantMessage"
const GROUP = "/static/im/v2/createImChatGroup"
const ACCOUNTS = "/static/im/v2/setHotelImAccounts"

const sendBody = (chatGroupId: unknown, instantMessage: object, hotelCode = "SIM-H1") => ({
    languageCode: "en-US",
    chatGroup: { hotelCode, chatGroupId },
    sender: { accountName: "frontdesk.sim" },
    instantMessage,
})

const groupBody = (reservationId: string, hotelCode = "SIM-H1", accountName = "frontdesk.sim") => ({
    languageCode: "en-US",
    chatGroup: { hotelCode, reservationId },
    sender: { accountName, role: "HotelCustomerService" },
})

const bind = (operationType: 0 | 1, ...accounts: ReadonlyArray<[hotelCode: string, accountName: string]>) => ({
    languageCode: "en-US",
    operationType,
    accounts: accounts.map(([hotelCode, accountName]) => ({ hotelCode, accountName, accountType: 1 })),
})

const codeOf = async (call: ReturnType<typeof post>) => at((await call).json, "code")

afterEach(stopSimulations)

describe("the Trip.com chat", () => {
    it("carries a guest's message to the app and takes the answer of the bound account only", async () => {
        const sim = await build()
        await sim.act("messages", { profileId: "p-an", text: "hello" })
        const chatGroupId = at(lastBody(sim), "chatGroup", "chatGroupId")

        const sent = await reply(sim, chatGroupId, "welcome")
        await post(sim, "/static/im/v2/setHotelImAccounts", {
            languageCode: "en-US",
            operationType: 0,
            accounts: [{ hotelCode: "SIM-H1", accountName: "other", accountType: 1 }],
        })
        const refused = await reply(sim, chatGroupId, "again")

        expect(sent.json).toMatchObject({ status: "Success" })
        expect(refused.json).toMatchObject({ status: "Failed", code: "BM000007" })
        await sim.close()
    })

    it("cannot be opened three days after the guest left", async () => {
        const sim = await build()
        await sim.forward(14 * DAY_MS)

        const group = await post(sim, "/static/im/v2/createImChatGroup", {
            languageCode: "en-US",
            chatGroup: { hotelCode: "SIM-H1", reservationId: "880000100" },
            sender: { accountName: "frontdesk.sim", role: "HotelCustomerService" },
        })

        expect(group.json).toMatchObject({ code: "BM000015" })
        await sim.close()
    })
})

describe("the refusals of a Trip.com message", () => {
    it("wants the content its type needs and a text of 5 KB at most", async () => {
        const sim = await build()
        await sim.act("messages", { profileId: "p-an", text: "hello" })
        const id = at(lastBody(sim), "chatGroup", "chatGroupId")
        const code = (message: object) => codeOf(post(sim, SEND, sendBody(id, message)))
        const image = { url: "https://img.test/a.jpg", thumbUrl: "https://img.test/a-small.jpg" }
        const card = { title: "Menu", url: "https://page.test/menu" }

        expect(await code({ type: 0, content: {} })).toBe("BM000010")
        expect(await code({ type: 1, content: { url: image.url } })).toBe("BM000010")
        expect(await code({ type: 2, content: { url: card.url } })).toBe("BM000010")
        expect(await code({ type: 0, content: { text: "\u20ac".repeat(1707) } })).toBe("BM000010")
        expect((await post(sim, SEND, sendBody(id, { type: 1, content: image }))).json).toMatchObject({
            status: "Success",
        })
        expect((await post(sim, SEND, sendBody(id, { type: 2, content: card }))).json).toMatchObject({
            status: "Success",
        })
        await sim.close()
    })

    it("refuses another hotel, a chat it does not have, a closed one and a hotel with no account", async () => {
        const sim = await build()
        await sim.act("messages", { profileId: "p-an", text: "hello" })
        const id = at(lastBody(sim), "chatGroup", "chatGroupId")
        const text = { type: 0, content: { text: "hi" } }

        expect(await codeOf(post(sim, SEND, sendBody(id, text, "SIM-H9")))).toBe("CB1001")
        expect(await codeOf(post(sim, SEND, sendBody("sim-cg-none", text)))).toBe("BM000010")
        await sim.act("close-chat", { chatGroupId: id })
        expect(await codeOf(post(sim, SEND, sendBody(id, text)))).toBe("BM000020")
        await post(sim, ACCOUNTS, bind(1, ["SIM-H1", "frontdesk.sim"]))
        expect(await codeOf(post(sim, SEND, sendBody(id, text)))).toBe("BM000012")
        await sim.close()
    })

    it("refuses a body that lacks a field", async () => {
        const sim = await build()

        for (const path of [SEND, GROUP, ACCOUNTS])
            expect(await codeOf(post(sim, path, { languageCode: "en-US" }))).toBe("CB1007")
        await sim.close()
    })
})

describe("the Trip.com chat group", () => {
    it("is opened for a confirmed booking, and the same one is given again", async () => {
        const sim = await build()

        const first = await post(sim, GROUP, groupBody("880000100"))
        const again = await post(sim, GROUP, groupBody("880000100"))

        expect(first.json).toMatchObject({ status: "Success" })
        expect(at(again.json, "result", "chatGroupId")).toBe(at(first.json, "result", "chatGroupId"))
        await sim.close()
    })

    it("refuses another hotel, another account, an unknown booking and one not yet confirmed", async () => {
        const sim = await build()

        expect(await codeOf(post(sim, GROUP, groupBody("880000100", "SIM-H9")))).toBe("CB1001")
        expect(await codeOf(post(sim, GROUP, groupBody("880000100", "SIM-H1", "other")))).toBe("BM000007")
        expect(await codeOf(post(sim, GROUP, groupBody("1")))).toBe("BM000010")
        await sim.act("book", { profileId: "p-an" })
        const pending = String(at(sim.state, "bookings", 0, "tripReservationId"))
        expect(await codeOf(post(sim, GROUP, groupBody(pending)))).toBe("BM000021")
        await sim.close()
    })
})

describe("the Trip.com IM accounts", () => {
    it("binds at most 10 accounts in one call and answers each account by itself", async () => {
        const sim = await build()
        const many = Array.from({ length: 11 }, (_, index): [string, string] => ["SIM-H1", `desk${index}`])

        expect(await codeOf(post(sim, ACCOUNTS, bind(0, ...many)))).toBe("CB1008")
        const bound = await post(sim, ACCOUNTS, bind(0, ["SIM-H9", "a"], ["SIM-H1", "desk"]))
        const unbound = await post(sim, ACCOUNTS, bind(1, ["SIM-H1", "other"], ["SIM-H1", "desk"]))

        expect([at(bound.json, "results", 0, "code"), at(bound.json, "results", 1, "code")]).toEqual(["CB1001", "0"])
        expect([at(unbound.json, "results", 0, "code"), at(unbound.json, "results", 1, "code")]).toEqual([
            "BM000007",
            "0",
        ])
        expect(at(sim.state, "imAccount")).toBeNull()
        await sim.close()
    })
})
