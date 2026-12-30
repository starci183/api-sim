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

const SUBJECT: unique symbol = Symbol("trip.chat.policy")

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

const reply = (sim: SimulationHarness, chatGroupId: unknown, text: string) =>
    post(sim, "/static/im/v2/sendHotelInstantMessage", {
        languageCode: "en-US",
        chatGroup: { hotelCode: "SIM-H1", chatGroupId },
        sender: { accountName: "frontdesk.sim" },
        instantMessage: { type: 0, content: { text } },
    })

afterEach(stopSimulations)

describe("a Trip.com chat group", () => {
    it("expires a chat the hotel opened when nobody answers in 24 hours", async () => {
        const sim = await build()
        const group = await post(sim, "/static/im/v2/createImChatGroup", {
            languageCode: "en-US",
            chatGroup: { hotelCode: "SIM-H1", reservationId: "880000100" },
            sender: { accountName: "frontdesk.sim", role: "HotelCustomerService" },
        })
        await sim.forward(25 * 3_600_000)

        const late = await reply(sim, at(group.json, "result", "chatGroupId"), "still there?")

        expect(late.json).toMatchObject({ code: "BM000020" })
        await sim.close()
    })
})
