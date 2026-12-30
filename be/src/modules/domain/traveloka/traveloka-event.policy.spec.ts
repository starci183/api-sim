import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { childOf, pathOf, readXml } from "@modules/platform/xml"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.event.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

/** The root of the last message the app got. */
const lastDocument = (sim: SimulationHarness) => {
    const read = readXml(Buffer.from(sim.received.at(-1)?.body ?? ""))
    return read.ok ? read.root : undefined
}

afterEach(stopSimulations)

describe("a Traveloka booking", () => {
    it("reaches the app with one room stay a room and the night rates", async () => {
        const sim = await build()

        await sim.act("book", { profileId: "p-an", nights: 2, rooms: 2 })

        const reservation = pathOf(lastDocument(sim), "HotelReservations", "HotelReservation")
        const stays = reservation && childOf(reservation, "RoomStays")
        expect(reservation?.attributes.ResStatus).toBe("Commit")
        expect(stays?.children).toHaveLength(2)
        expect(sim.received.at(-1)?.body).toContain('AmountAfterTax="3520000.00"')
        expect(sim.received.at(-1)?.headers["content-type"]).toBe("application/xml")
        await sim.close()
    })

    it("is modified and cancelled under the same id, and a cancelled one stays cancelled", async () => {
        const sim = await build()
        await sim.act("book", { profileId: "p-an" })
        const bookingId = "9900000001"

        await sim.act("change", { bookingId })
        const changed = sim.received.at(-1)?.body ?? ""
        await sim.act("cancel", { bookingId })

        expect(changed).toContain('ResStatus="Modify"')
        expect(changed).toContain(`ResID_Value="${bookingId}"`)
        expect(sim.received.at(-1)?.body).toContain(`<UniqueID Type="14" ID="${bookingId}"`)
        await expect(sim.act("cancel", { bookingId })).rejects.toThrow()
        await sim.close()
    })

    it("asks the hotel whether a room is free", async () => {
        const sim = await build()
        await sim.configure({ availabilityUrl: `${sim.webhookUrl}/availability` })

        await sim.act("check-availability", { profileId: "p-an" })

        expect(sim.received.at(-1)?.path).toContain("/availability")
        expect(lastDocument(sim)?.name).toBe("OTA_HotelAvailRQ")
        await sim.close()
    })
})
