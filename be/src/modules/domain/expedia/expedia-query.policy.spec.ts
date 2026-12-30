import { Test } from "@nestjs/testing"
import { askExpedia, memberOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { cursorOf, positionOf } from "./expedia-query.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.query.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => positionOf }],
    }).compile()
    return moduleRef.get<typeof positionOf>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

const LIST = `query ($filter: ReservationFilterInput) {
    property(id: "12345678") { reservations(filter: $filter, pageSize: 10) { totalCount } }
}`

const FILTERS = [
    [{ checkInDate: { from: "2026-01-25" } }, 2],
    [{ checkOutDate: { from: "2026-01-01", to: "2026-01-14" } }, 4],
    [{ lastUpdatedDateTime: { from: "2027-01-01T00:00:00Z", to: "2027-01-02T00:00:00Z" } }, 0],
    [{ alternativeIds: [{ itineraryReference: "762187114000" }] }, 1],
    [{ status: ["CANCELLED"] }, 0],
    [{ supplierConfirmationStatus: "NOT_CONFIRMED" }, 6],
] as const

describe("the reservation queries", () => {
    it("reads and writes a cursor and refuses another", async () => {
        const position = await subject()

        expect([position(cursorOf(7)), position(null)]).toEqual([7, 0])
        expect(() => position("!")).toThrow("EXPEDIA_INPUT_INVALID")
    })

    it.each(FILTERS)("keeps to the filter %j", async (filter, count) => {
        const sim = await build()

        const listed = await askExpedia(sim, LIST, { filter })

        expect(memberOf(listed.json, "data", "property", "reservations", "totalCount")).toBe(count)
    })

    it("refuses a page of nothing and an unknown id", async () => {
        const sim = await build()

        const empty = await askExpedia(sim, '{ property(id: "12345678") { reservations(pageSize: 0) { totalCount } } }')
        const unknown = await askExpedia(sim, '{ reservation(id: "1") { id } }')

        expect(memberOf(empty.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
        expect(memberOf(unknown.json, "errors", 0, "extensions", "code")).toBe("NOT_FOUND")
    })
})
