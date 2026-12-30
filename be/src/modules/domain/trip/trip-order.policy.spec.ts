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

const SUBJECT: unique symbol = Symbol("trip.order.policy")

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

const report = (sim: SimulationHarness, tripReservationId: string, more: object = {}) =>
    post(sim, "/order/v2/json/reservationInfoNotify", {
        languageCode: "en-US",
        reservations: [{ tripReservationId, reservationStatus: "Reserved", bookDetails: {}, ...more }],
    })

afterEach(stopSimulations)

describe("the hotel's reports to Trip.com", () => {
    it("keeps what the hotel reports and takes a check-in only as booked", async () => {
        const sim = await build()
        const { result } = await sim.act("book", { profileId: "p-an" })
        const id = String(at(result, "tripReservationId"))
        await report(sim, id, { supplierReservationId: "PMS-9" })
        const info = {
            tripReservationId: id,
            hotelConfirmationNo: "H-9",
            auditType: "I",
            estimatedArrivalDate: at(result, "stay", "checkIn"),
            estimatedDepartureDate: at(result, "stay", "checkOut"),
            clientName: "An",
            auditTime: "2026-01-29 14:00",
            roomNo: "305",
            realArrivalTime: "2026-01-29 14:00",
        }
        const audit = (bookingAuditInfos: ReadonlyArray<object>) =>
            post(sim, "/order/v2/json/bookingAuditNotify", { languageCode: "en-US", bookingAuditInfos })

        const accepted = await audit([info])
        const noShow = await audit([{ ...info, auditType: "N" }])
        const tooMany = await audit(Array.from({ length: 6 }, () => info))

        expect(sim.state).toMatchObject({ bookings: [{ status: "Reserved", supplierReservationId: "PMS-9" }, {}] })
        expect(accepted.json).toMatchObject({ bookingAuditResults: [{ auditStatus: "Success" }] })
        expect(noShow.json).toMatchObject({ bookingAuditResults: [{ auditStatus: "Failed" }] })
        expect(tooMany.json).toMatchObject({ code: "CB1008" })
        await sim.close()
    })
})
