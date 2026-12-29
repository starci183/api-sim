import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { isBookingOpen } from "./booking-window.policy"
import { bookingSeed } from "./booking-seed.policy"
import type { BookingConversation, BookingReservation } from "./booking.contracts"
const SUBJECT: unique symbol = Symbol("booking-window.policy")

const subject = { isBookingOpen, bookingSeed }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Opening = Parameters<typeof bookingSeed>[1]

const NOW = new Date("2026-01-15T03:00:00.000Z")
const OPENING: Opening = {
    place: mock<NonNullable<Opening["place"]>>({ name: "Garden", fields: { propertyId: "1000001" } }),
    shop: mock<Opening["shop"]>({ id: "shop-a", name: "Garden" }),
    content: "sample",
    part: "shop",
}

describe("the time a Booking.com conversation takes messages", () => {
    it("stays open for a week after the stay and closes then", async () => {
        const { isBookingOpen: isOpen, bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)
        const reservation = mock<BookingReservation>(state.reservations.at(0))
        const conversation = mock<BookingConversation>(state.conversations.at(0))
        const at = (days: number) => new Date(Date.parse(reservation.room.departure) + days * 86_400_000)

        expect(isOpen(reservation, conversation, at(7))).toBe(true)
        expect(isOpen(reservation, conversation, at(8))).toBe(false)
    })
})
