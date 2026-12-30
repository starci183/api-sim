import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { AgodaBooking, AgodaBookingDraft, AgodaState } from "./agoda.contracts"
import { AGODA_FIRST } from "./agoda-chat.policy"

const DAY_MS = 86_400_000
const WEEK = 7
const NIGHTLY = 90

/** The day `count` days after `from`, as `YYYY-MM-DD`. */
export const dayAfter = (from: Date | string, count: number): string =>
    new Date(new Date(from).getTime() + count * DAY_MS).toISOString().slice(0, 10)

/** The nights of a stay. */
export const nightsOf = ({ arrival, departure }: Pick<AgodaBooking, "arrival" | "departure">): number =>
    Math.round((Date.parse(departure) - Date.parse(arrival)) / DAY_MS)

/** A new booking of this hotel, put first in the list. */
export const bookRoom = (context: SimulationContext<AgodaState>, draft: AgodaBookingDraft): AgodaBooking => {
    const now = context.now()
    const arrival = draft.arrival ?? dayAfter(now, WEEK)
    const booking: AgodaBooking = {
        id: String(context.nextNumber("booking", AGODA_FIRST.booking)),
        createdAt: now.toISOString(),
        lastAction: now.toISOString(),
        status: "ConfirmBooking",
        acknowledge: 0,
        arrival,
        departure: dayAfter(arrival, draft.nights ?? 1),
        adults: draft.adults ?? 2,
        profileId: draft.profileId,
        guestName: context.profiles.find(({ id }) => id === draft.profileId)?.name ?? draft.profileId,
        nightly: NIGHTLY,
        currency: "USD",
    }
    context.state.bookings = [booking, ...context.state.bookings]
    return booking
}
