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

const SUBJECT: unique symbol = Symbol("trip.action.policy")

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

describe("what Trip.com's service does", () => {
    it("says so when customer service closes it", async () => {
        const sim = await build()
        await sim.act("messages", { profileId: "p-an" })
        const chatGroupId = at(lastBody(sim), "chatGroup", "chatGroupId")

        await sim.act("close-chat", { chatGroupId })

        expect(at(lastBody(sim), "instantMessage", "type")).toBe("1003")
        expect((await reply(sim, chatGroupId, "late")).json).toMatchObject({ code: "BM000020" })
        await sim.close()
    })
})

describe("a traveller at Trip.com", () => {
    it("lengthens a booking and cannot touch a cancelled one", async () => {
        const sim = await build()

        await sim.act("change", { reservationId: "880000100", hard: true, nights: 4 })
        sim.reply(200, '{"status":"Cancelled"}')
        await sim.act("cancel", { reservationId: "880000100" })

        expect(sim.received[0]?.body).toContain('"reservationType":"HardModify"')
        expect(sim.received[0]?.body).toContain('"totalBeforeTax":3600000')
        await expect(sim.act("repeat", { reservationId: "880000100" })).rejects.toThrow()
        await sim.close()
    })
})

/** The id the traveller's first booking gets, after the one the hotel starts with. */
const NEW_BOOKING = "880000101"

describe("what the hotel does with a booking in eBooking", () => {
    it("confirms a waiting booking with its own number, once", async () => {
        const sim = await build()
        await sim.act("book", { profileId: "p-an" })

        await sim.act("confirm", { reservationId: NEW_BOOKING, confirmationNo: "H-2001" })

        expect(at(sim.state, "bookings", 0)).toMatchObject({ status: "Reserved", hotelConfirmationNo: "H-2001" })
        await expect(sim.act("reject", { reservationId: NEW_BOOKING })).rejects.toThrow()
        await sim.close()
    })

    it("rejects a waiting booking", async () => {
        const sim = await build()
        await sim.act("book", { profileId: "p-an" })

        await sim.act("reject", { reservationId: NEW_BOOKING })

        expect(at(sim.state, "bookings", 0)).toMatchObject({ status: "Failed" })
        await sim.close()
    })

    it("takes a change and a cancel of the traveller's newest booking when none is named", async () => {
        const sim = await build()
        await sim.act("book", { profileId: "p-an" })

        await sim.act("change", { profileId: "p-an", hard: true })
        sim.reply(200, '{"status":"Cancelled"}')
        await sim.act("cancel", { profileId: "p-an" })

        expect(at(sim.state, "bookings", 0)).toMatchObject({ tripReservationId: NEW_BOOKING, status: "Cancelled" })
        await sim.close()
    })
})
