import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { otaModified, otaNew, bookingTotal } from "./booking-ota.policy"
import { writeXml } from "@modules/platform/xml"
import { bookingSeed } from "./booking-seed.policy"
import type { BookingReservation } from "./booking.contracts"

const SUBJECT: unique symbol = Symbol("booking-ota.policy")

const subject = { otaModified, otaNew, bookingTotal, bookingSeed }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Opening = Parameters<typeof bookingSeed>[1]

const CANCELLED: BookingReservation["status"] = "cancelled"
const NOW = new Date("2026-01-15T03:00:00.000Z")
const OPENING: Opening = {
    place: mock<NonNullable<Opening["place"]>>({ name: "Garden", fields: { propertyId: "1000001" } }),
    shop: mock<Opening["shop"]>({ id: "shop-a", name: "Garden" }),
    content: "sample",
    part: "shop",
}

describe("a reservation in the OTA form", () => {
    it("states the total of the nights and the token only when it is asked", async () => {
        const { otaNew: write, bookingTotal: total, bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)
        const first = mock<BookingReservation>(state.reservations.at(0))
        const plain = writeXml(write(state, [first], false))

        expect(total(first)).toBe(180_000_000)
        expect(plain).toContain('AmountAfterTax="180000000"')
        expect(plain).not.toContain(first.responseToken)
        expect(writeXml(write(state, [first], true))).toContain(first.responseToken)
    })

    it("says of each change whether it was modified or cancelled", async () => {
        const { otaModified: write, bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)
        const reservations = state.reservations
            .slice(0, 2)
            .map((one, index) => ({ ...one, status: index === 1 ? CANCELLED : one.status }))

        const text = writeXml(write(state, reservations, false))

        expect(text).toContain('ResStatus="Modified"')
        expect(text).toContain('ResStatus="Cancelled"')
    })
})
