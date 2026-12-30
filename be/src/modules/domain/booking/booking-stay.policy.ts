import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingConversation, BookingGuest, BookingQueue, BookingReservation } from "./booking.contracts"
import { bookingDayAfter } from "./booking-date.policy"
import { bookingUuid } from "./booking-id.policy"

const FALLBACK_MS = 30 * 60 * 1000
const NIGHT_CENTS = 90_000_000
const RATE_PLAN = 900001

type Context = SimulationContext<BookingStore>

/** The guest a person of the simulator books as: the first word is the family name, as in Vietnamese. */
export const bookingGuest = (profileId: string, name: string): BookingGuest => {
    const [surname = name, ...given] = name.split(" ")
    return {
        givenName: given.join(" ") || surname,
        surname: given.length > 0 ? surname : "",
        email: `${profileId}.${bookingUuid(profileId).slice(0, 6)}@guest.example.test`,
        countryCode: "VN",
    }
}

/** What a new reservation is made of. */
export interface BookingStay {
    /** Who books. */
    readonly profileId: string
    /** Their name. */
    readonly name: string
    /** When it is booked. */
    readonly at: Date
    /** The ten digits of the reservation. */
    readonly id: string
    /** How many days from `at` the guest arrives; negative for a past stay. */
    readonly daysAhead: number
    /** How many nights. */
    readonly nights: number
    /** The room, by name. */
    readonly room: string
}

/** A new reservation that waits in the queue of the new ones, and its empty conversation. */
export const bookingStay = (
    { profileId, name, at, id, daysAhead, nights, room }: BookingStay,
    propertyId: number,
): readonly [BookingReservation, BookingConversation] => {
    const made = at.toISOString()
    const guest = bookingGuest(profileId, name)
    const reservation: BookingReservation = {
        id,
        title: `${name}, ${id}`,
        profileId,
        createdAt: made,
        changedAt: made,
        status: "new",
        ackPending: "new",
        pendingSince: made,
        responseToken: bookingUuid("token", id, made).slice(0, 8),
        isFallbackSent: false,
        guest,
        room: {
            roomReservationId: `5${id.slice(1)}`,
            typeCode: Number(`${propertyId}01`),
            name: room,
            arrival: bookingDayAfter(at, daysAhead),
            departure: bookingDayAfter(at, daysAhead + nights),
            guests: 2,
            ratePlan: RATE_PLAN,
            nightly: NIGHT_CENTS,
        },
    }
    const conversation: BookingConversation = {
        id: bookingUuid("conversation", String(propertyId), id),
        reservationId: id,
        profileId,
        guestId: bookingUuid("guest", String(propertyId), profileId),
        propertyParticipantId: bookingUuid("property", String(propertyId)),
        messages: [],
    }
    return [reservation, conversation]
}

/**
 * Puts a reservation in a queue. One that waits half an hour of simulated time unacknowledged is marked as if the
 * property got the fallback e-mail.
 */
export const bookingQueueUp = (context: Context, reservation: BookingReservation, queue: BookingQueue): void => {
    const at = context.now().toISOString()
    reservation.ackPending = queue
    reservation.changedAt = at
    reservation.pendingSince = at
    reservation.isFallbackSent = false
    reservation.responseToken = context.randomHex(8)
    const { id } = reservation
    context.after(FALLBACK_MS, (later) => {
        const found = later.state.reservations.find((one) => one.id === id)
        if (found && found.ackPending !== null && found.pendingSince === at) found.isFallbackSent = true
    })
}
