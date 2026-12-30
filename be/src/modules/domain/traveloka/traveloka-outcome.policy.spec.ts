import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.outcome.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the app's answer to a Traveloka booking", () => {
    it("keeps whether it was taken and the app's own number", async () => {
        const sim = await build()
        sim.reply(
            200,
            '<OTA_HotelResNotifRS><Success/><HotelReservations><HotelReservation><ResGlobalInfo><HotelReservationIDs><HotelReservationID ResID_Value="PMS-9"/></HotelReservationIDs></ResGlobalInfo></HotelReservation></HotelReservations></OTA_HotelResNotifRS>',
        )
        await sim.act("book", { profileId: "p-an" })
        const taken = structuredClone(sim.state)
        sim.reply(200, '<OTA_HotelResNotifRS><Errors><Error Code="375">no</Error></Errors></OTA_HotelResNotifRS>')
        await sim.act("cancel", { bookingId: "9900000001" })

        expect(taken).toMatchObject({ bookings: [{ accepted: true, providerRef: "PMS-9", errorCode: "" }] })
        expect(sim.state).toMatchObject({ bookings: [{ accepted: false, providerRef: "PMS-9", errorCode: "375" }] })
        await sim.close()
    })
})
