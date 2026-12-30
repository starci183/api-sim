import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRIP_VENDOR } from "./trip-vendor.policy"
import { TRIP_MESSAGES } from "./messages/trip.messages"

const SUBJECT: unique symbol = Symbol("trip.seed.policy")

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

describe("a second shop at Trip.com", () => {
    it("is a hotel of its own, chosen by its partner code", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second" })
        await other.act("book", { profileId: "p-an" })

        expect(other.settings.values.partnerCode).not.toBe("880100")
        expect(at(lastBody(sim), "hotelCode")).not.toBe("SIM-H1")
        expect(sim.state).toMatchObject({ bookings: [{ tripReservationId: "880000100" }] })
        await sim.close()
    })
})

describe("the account of a hotel at Trip.com", () => {
    it("gives two shops two names and two ids, and no booking crosses over", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second" })

        await other.act("book", { profileId: "p-an" })

        const own = { hotelCode: "SIM-H1", name: TRIP_MESSAGES.vi["seed.hotelName"] }
        expect(at(sim.state, "property")).toEqual(own)
        expect(at(other.state, "property", "name")).not.toBe(own.name)
        expect(at(other.state, "property", "hotelCode")).not.toBe(own.hotelCode)
        expect(at(sim.state, "bookings")).toHaveLength(1)
        await sim.close()
    })
})
