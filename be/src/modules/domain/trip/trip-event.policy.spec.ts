import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { tripEncrypted } from "./trip-guest.policy"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.event.policy")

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

const lastBody = (sim: SimulationHarness): unknown => {
    try {
        const value: unknown = JSON.parse(sim.received.at(-1)?.body ?? "null")
        return value
    } catch (error) {
        return error
    }
}

afterEach(stopSimulations)

describe("a Trip.com booking message", () => {
    it("reaches the app whole, with no contact of the guest in clear", async () => {
        const sim = await build()

        const { result } = await sim.act("book", { profileId: "p-an", nights: 2, rooms: 2 })

        expect(lastBody(sim)).toMatchObject({
            reservationType: "new",
            tripReservationId: at(result, "tripReservationId"),
            hotelCode: "SIM-H1",
            numberOfUnits: 2,
            totalBeforeTax: 3_600_000,
            totalAfterTax: 3_960_000,
        })
        expect(at(lastBody(sim), "contactInfo", "guestPhone")).toBe(
            tripEncrypted("84900000001", sim.settings.values.accountName ?? ""),
        )
        expect(at(lastBody(sim), "contactInfo", "guestEmail")).toBe(
            tripEncrypted("an@example.test", sim.settings.values.accountName ?? ""),
        )
        expect(sim.received.at(-1)?.headers).toMatchObject({ code: "880100" })
        await sim.close()
    })

    it("goes to the address of its own kind when the setup names one", async () => {
        const sim = await build()
        await sim.configure({ cancelUrl: `${sim.webhookUrl}/cancel` })

        await sim.act("cancel", { reservationId: "880000100", penalty: 100_000 })

        expect(sim.received.at(-1)?.path).toContain("/cancel")
        expect(lastBody(sim)).toMatchObject({ supplierReservationId: "PMS-1001", penalty: 100_000 })
        await sim.close()
    })
})
