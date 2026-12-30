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
