import type { BookingConversation, BookingReservation } from "./booking.contracts"

const DAY_MS = 86_400_000
const AFTER_STAY_DAYS = 7
const AFTER_GUEST_DAYS = 14

/**
 * Whether the property may still write. It may until seven days after the departure or the cancellation, and a message of
 * the guest gives fourteen more days.
 */
export const isBookingOpen = (
    reservation: BookingReservation,
    conversation: BookingConversation,
    now: Date,
): boolean => {
    const end =
        reservation.status === "cancelled" ? Date.parse(reservation.changedAt) : Date.parse(reservation.room.departure)
    const asked = conversation.messages.findLast(({ from }) => from === "guest")
    const byStay = end + AFTER_STAY_DAYS * DAY_MS
    const byGuest = asked ? Date.parse(asked.at) + AFTER_GUEST_DAYS * DAY_MS : 0
    return now.getTime() <= Math.max(byStay, byGuest)
}
