import { Test } from "@nestjs/testing"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import {
    agodaDetailRequest,
    agodaSignIn,
    askAgodaXml,
    xmlElementOf,
    xmlTextOf,
} from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.retrieval.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

const listRequest = (type: string, from: Date, to: Date, extra = ""): string =>
    `<?xml version="1.0"?><request type="${type}"><criteria from="${from.toISOString()}" to="${to.toISOString()}"${extra}>` +
    `<property id="5550001"/></criteria></request>`

const ago = (sim: SimulationHarness, ms: number): Date => new Date(sim.clock.now().getTime() - ms)

afterEach(stopSimulations)

describe("the bookings of Agoda", () => {
    it("lists what changed in the last hour and what was booked in a range of days", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        await sim.act("book", { profileId: "p-an" })
        const now = sim.clock.now()

        const recent = await askAgodaXml(sim, headers, listRequest("9", ago(sim, 60_000), now))
        const all = await askAgodaXml(sim, headers, listRequest("3", ago(sim, 86_400_000), now))
        const cancelled = await askAgodaXml(
            sim,
            headers,
            listRequest("3", ago(sim, 86_400_000), now, ' status="CancelBooking"'),
        )

        expect(recent.headers["content-type"]).toBe("text/xml; charset=utf-8")
        expect(recent.text).toContain('booking_id="800900101"')
        expect(recent.text).not.toContain('booking_id="800900100"')
        expect(all.text).toContain('booking_id="800900100"')
        expect(cancelled.text).not.toContain("booking_id=")
        await sim.close()
    })

    it("gives the whole booking, with a price for each night and the guest's name", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        await sim.act("book", { profileId: "p-an", arrival: "2026-03-01", nights: 2 })

        const detail = await askAgodaXml(sim, headers, agodaDetailRequest("800900101"))
        const unnamed = await askAgodaXml(sim, headers, agodaDetailRequest("800900101").replace(' type="4"', ""))

        expect(detail.text).toContain('arrival="2026-03-01" departure="2026-03-03" status="ConfirmBooking"')
        expect(detail.text).toContain('currency="USD" sell_inclusive_amt="180.00"')
        expect(detail.text).toContain('<price date="2026-03-02" sell_inclusive_amt="90.00" type="Room"/>')
        expect(xmlElementOf(detail.text, "bookings", "booking", "customer")?.attributes).toEqual({
            first_name: "An",
            last_name: SEED_NAMES["p-an"].split(" ").slice(0, -1).join(" "),
            nationality: "Vietnam",
        })
        expect(xmlTextOf(detail.text, "bookings", "booking", "paymentmodel")).toBe("2")
        expect(unnamed.text).toContain('booking_id="800900101"')
        await sim.close()
    })

    it.each([
        ["9", 3_700_000, "11105"],
        ["9", 741 * 86_400_000, "11101"],
        ["3", 91 * 86_400_000, "4102"],
        ["3", 741 * 86_400_000, "4101"],
        ["3", -60_000, "1101"],
    ])("refuses a type %s list from %d ms ago with %s", async (type, ms, code) => {
        const sim = await build()
        const headers = await agodaSignIn(sim)

        const answer = await askAgodaXml(sim, headers, listRequest(type, ago(sim, ms), sim.clock.now()))

        expect(answer.text).toContain(`code="${code}"`)
        await sim.close()
    })

    it("refuses another time zone, a document with a type of its own, an unknown call and no token", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        const zones =
            '<request type="3"><criteria from="2026-01-14T00:00:00+07:00" to="2026-01-15T00:00:00Z">' +
            '<property id="5550001"/></criteria></request>'

        const zoned = await askAgodaXml(sim, headers, zones)
        const entity = await askAgodaXml(sim, headers, '<!DOCTYPE a [<!ENTITY x "y">]><request type="9"/>')
        const unknown = await askAgodaXml(sim, headers, '<request type="7"><criteria/></request>')
        const foreign = await askAgodaXml(sim, headers, agodaDetailRequest("800900100").replace("5550001", "42"))
        const unsigned = await askAgodaXml(sim, {}, agodaDetailRequest("800900100"))

        expect(zoned.text).toContain('code="4103"')
        expect(entity.text).toContain('code="9001"')
        expect(unknown.text).toContain('code="9001"')
        expect([foreign.status, unsigned.status]).toEqual([403, 403])
        await sim.close()
    })
})
