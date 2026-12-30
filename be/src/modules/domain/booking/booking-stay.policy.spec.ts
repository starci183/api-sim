import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { Test } from "@nestjs/testing"
import { bookingGuest, bookingQueueUp, bookingStay } from "./booking-stay.policy"

const SUBJECT: unique symbol = Symbol("booking-stay.policy")

const subject = { bookingGuest, bookingQueueUp, bookingStay }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type SimulationWork<State> = (context: SimulationContext<State>) => void

const STAY = {
    id: "4100200001",
    profileId: "p-an",
    name: "Le Van An",
    at: new Date("2026-01-15T03:00:00.000Z"),
    daysAhead: 2,
    nights: 3,
    room: "Garden room",
}

describe("a Booking.com stay", () => {
    it("splits the name, keeps the family name first and waits to be acknowledged", async () => {
        const { bookingStay: stayOf, bookingGuest: guestOf } = await build()
        const [reservation, conversation] = stayOf(STAY, 1_000_001)

        expect([reservation.guest.surname, reservation.guest.givenName]).toEqual(["Le", "Van An"])
        expect([reservation.room.arrival, reservation.room.departure]).toEqual(["2026-01-17", "2026-01-20"])
        expect([reservation.ackPending, conversation.reservationId]).toEqual(["new", STAY.id])
        expect(guestOf("p-x", "An").givenName).toBe("An")
    })

    it("sends the fallback only when nobody acknowledged it in time", async () => {
        const { bookingStay: stayOf, bookingQueueUp: queueUp } = await build()
        const [reservation] = stayOf(STAY, 1_000_001)
        const work: Array<SimulationWork<BookingStore>> = []
        const context = mock<SimulationContext<BookingStore>>({
            now: () => STAY.at,
            randomHex: () => "abcd1234",
            after: (_: number, run: SimulationWork<BookingStore>) => {
                work.push(run)
            },
            state: mock<BookingStore>({ reservations: [reservation] }),
        })

        queueUp(context, reservation, "modify")
        work[0]?.(context)

        expect([reservation.ackPending, reservation.responseToken, reservation.isFallbackSent]).toEqual([
            "modify",
            "abcd1234",
            true,
        ])
    })
})
