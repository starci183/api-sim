import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { basicHeader } from "./traveloka-auth.policy"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.stock.policy")

const BASE = "/accom/v1/xml/opentravel/simprovider/ari"

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

const authOf = (sim: SimulationHarness) => ({
    authorization: basicHeader(sim.settings.values.username ?? "", sim.settings.values.password ?? ""),
})

const post = (sim: SimulationHarness, path: string, body: string) =>
    sim.call("POST", `${BASE}${path}`, { headers: authOf(sim), body })

const push = (sim: SimulationHarness, date: string, inner: string, more = "") =>
    post(
        sim,
        "/accom-availability-restrictions/:push",
        `<OTA_HotelAvailNotifRQ EchoToken="t-3"><AvailStatusMessages HotelCode="SIM-H1">` +
            `<AvailStatusMessage ${more}><StatusApplicationControl Start="${date}" End="${date}" InvTypeCode="501"/>` +
            `${inner}</AvailStatusMessage></AvailStatusMessages></OTA_HotelAvailNotifRQ>`,
    )

/** A day `ahead` days after the simulated clock. */
const day = (sim: SimulationHarness, ahead: number): string =>
    new Date(sim.clock.now().getTime() + ahead * 86_400_000).toISOString().slice(0, 10)

afterEach(stopSimulations)

describe("what the hotel pushes to Traveloka", () => {
    it("stops the sale of a night it closed, and all messages are refused when one is wrong", async () => {
        const sim = await build()
        const date = day(sim, 14)

        const wrong = await push(sim, date, '<RestrictionStatus Restriction="Weekend" Status="Close"/>')
        await sim.act("book", { profileId: "p-an" })
        const closed = await push(sim, date, '<RestrictionStatus Restriction="Master" Status="Close"/>')

        expect(wrong.text).toContain('Code="320"')
        expect(closed.text).toContain("Success")
        await expect(sim.act("book", { profileId: "p-an" })).rejects.toThrow()
        await sim.close()
    })

    it("sells no more rooms than are left", async () => {
        const sim = await build()
        await push(sim, day(sim, 14), "", 'BookingLimit="1"')

        await expect(sim.act("book", { profileId: "p-an", rooms: 2 })).rejects.toThrow()
        await sim.act("book", { profileId: "p-an", rooms: 1 })

        expect(sim.received).toHaveLength(1)
        await sim.close()
    })
})
