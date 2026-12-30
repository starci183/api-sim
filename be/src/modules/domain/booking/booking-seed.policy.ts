import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingMessage, BookingReview } from "./booking.contracts"
import { BOOKING_MESSAGES } from "./messages/booking.messages"
import { bookingUuid } from "./booking-id.policy"
import { bookingStay, type BookingStay } from "./booking-stay.policy"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const HOUR_MS = 3_600_000

const words = (key: string): string => BOOKING_MESSAGES.vi[key] ?? ""

/** The stays of the sample: one that waits for the app, and two that are over and acknowledged. */
const sampleStays = (now: Date): ReadonlyArray<BookingStay> => [
    {
        id: "4100200298",
        profileId: "p-binh",
        name: SEED_NAMES["p-binh"],
        at: new Date(now.getTime() - 20 * 24 * HOUR_MS),
        daysAhead: 5,
        nights: 2,
        room: words("seed.roomGarden"),
    },
    {
        id: "4100200299",
        profileId: "p-chi",
        name: SEED_NAMES["p-chi"],
        at: new Date(now.getTime() - 12 * 24 * HOUR_MS),
        daysAhead: 8,
        nights: 1,
        room: words("seed.roomRiver"),
    },
    {
        id: "4100200300",
        profileId: "p-an",
        name: SEED_NAMES["p-an"],
        at: new Date(now.getTime() - HOUR_MS / 6),
        daysAhead: 10,
        nights: 1,
        room: words("seed.roomRiver"),
    },
]

const reviewOf = (
    now: Date,
    reservationId: string,
    profileId: keyof typeof SEED_NAMES,
    isWritten: boolean,
): BookingReview => {
    const at = new Date(now.getTime() - HOUR_MS * 24).toISOString()
    return {
        id: `sim${bookingUuid("review", reservationId).slice(0, 8)}`,
        reservationId,
        profileId,
        title: `${SEED_NAMES[profileId]}, ${isWritten ? 8 : 9}/10`,
        createdAt: at,
        changedAt: at,
        score: isWritten ? 8 : 9,
        content: isWritten
            ? {
                  language: "vi",
                  headline: words("seed.reviewHeadline"),
                  positive: words("seed.reviewPositive"),
                  negative: words("seed.reviewNegative"),
              }
            : null,
        reply: null,
    }
}

const guestMessage = (now: Date, propertyId: number): BookingMessage => ({
    id: bookingUuid("message", String(propertyId), "seed"),
    from: "guest",
    type: "free_text",
    text: words("seed.guestAsk"),
    at: new Date(now.getTime() - HOUR_MS / 12).toISOString(),
    isRedacted: false,
    topic: null,
    isQueued: true,
    deliveryId: null,
})

/** Shows the account of the shop as it is now: its property id and the name of the property. */
export const bookingDress = (state: BookingStore, _shop: Opening["shop"], place: Opening["place"]): void => {
    state.propertyId = Number(place?.fields.propertyId ?? 0)
    state.propertyName = place?.name ?? ""
}

/** The data a shop starts with: the sample, or an empty property for a shop out of a file. No app is connected. */
export const bookingSeed = (now: Date, { shop, place, content }: Opening): BookingStore => {
    const state: BookingStore = {
        propertyId: 0,
        propertyName: "",
        reservations: [],
        conversations: [],
        reviews: [],
        tokens: [],
        tokenCalls: [],
    }
    bookingDress(state, shop, place)
    if (content !== "sample") return state
    for (const stay of sampleStays(now)) {
        const [reservation, conversation] = bookingStay(stay, state.propertyId)
        if (stay.profileId !== "p-an") reservation.ackPending = null
        else conversation.messages.push(guestMessage(now, state.propertyId))
        state.reservations.push(reservation)
        state.conversations.push(conversation)
    }
    state.reviews.push(reviewOf(now, "4100200298", "p-binh", true), reviewOf(now, "4100200299", "p-chi", false))
    return state
}
