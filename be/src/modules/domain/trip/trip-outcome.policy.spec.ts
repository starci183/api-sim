import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { tripAuthorization } from "./trip-auth.policy"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.outcome.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRIP_VENDOR }, ...simulationProviders(TRIP_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRIP_VENDOR>(SUBJECT))
}

const headersOf = (sim: SimulationHarness) => {
    const { partnerCode = "", accountName = "", accountPassword = "" } = sim.settings.values
    return { code: partnerCode, authorization: tripAuthorization(accountName, accountPassword) }
}

const post = (sim: SimulationHarness, path: string, json: object) =>
    sim.call("POST", path, { headers: headersOf(sim), json })

afterEach(stopSimulations)

describe("the app's answer to a booking", () => {
    it("confirms it with the hotel's numbers, or fails it", async () => {
        const sim = await build()
        sim.reply(200, '{"status":"Reserved","supplierReservationId":"PMS-7","hotelConfirmationNo":"H-7"}')
        await sim.act("book", { profileId: "p-an" })
        sim.reply(200, '{"status":"Failed","code":"BTR01000"}')
        await sim.act("book", { profileId: "p-an" })

        expect(sim.state).toMatchObject({
            bookings: [
                { status: "Failed" },
                { status: "Reserved", supplierReservationId: "PMS-7", hotelConfirmationNo: "H-7" },
                {},
            ],
        })
        await sim.close()
    })

    it("keeps a booking whose cancel the hotel rejected, and opens no chat for an unanswered one", async () => {
        const sim = await build()
        sim.reply(200, '{"status":"Rejected"}')
        await sim.act("cancel", { reservationId: "880000100" })
        sim.reply(500)
        await sim.act("book", { profileId: "p-an" })

        const group = await post(sim, "/static/im/v2/createImChatGroup", {
            languageCode: "en-US",
            chatGroup: { hotelCode: "SIM-H1", reservationId: "880000101" },
            sender: { accountName: "frontdesk.sim", role: "HotelCustomerService" },
        })

        expect(sim.state).toMatchObject({ bookings: [{ status: "Pending" }, { status: "Reserved" }] })
        expect(group.json).toMatchObject({ code: "BM000021" })
        await sim.close()
    })

    it("keeps a cancel the app answers Pending as a request, until the app reports it", async () => {
        const sim = await build()
        sim.reply(200, '{"status":"Pending"}')
        await sim.act("cancel", { reservationId: "880000100" })

        expect(sim.state).toMatchObject({ bookings: [{ status: "Reserved", cancelAsked: true }] })

        await post(sim, "/order/v2/json/reservationInfoNotify", {
            languageCode: "en-US",
            reservations: [
                { tripReservationId: 880000100, requestType: 2, reservationStatus: "Cancelled", bookDetails: {} },
            ],
        })

        expect(sim.state).toMatchObject({ bookings: [{ status: "Cancelled", cancelAsked: false }] })
        await sim.close()
    })

    it("cancels the booking the app answers Cancelled", async () => {
        const sim = await build()
        sim.reply(200, '{"status":"Cancelled"}')
        await sim.act("cancel", { reservationId: "880000100" })

        expect(sim.state).toMatchObject({ bookings: [{ status: "Cancelled", cancelAsked: false }] })
        await sim.close()
    })
})
