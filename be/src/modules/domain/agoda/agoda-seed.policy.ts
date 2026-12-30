import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { AgodaBooking, AgodaConversation, AgodaState } from "./agoda.contracts"
import { dayAfter } from "./agoda-booking.policy"
import { AGODA_FIRST, writableUntilOf } from "./agoda-chat.policy"
import { AGODA_MESSAGES } from "./messages/agoda.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const HOUR_MS = 3_600_000

const sampleBooking = (now: Date): AgodaBooking => {
    const at = new Date(now.getTime() - 2 * HOUR_MS).toISOString()
    const arrival = dayAfter(now, 10)
    return {
        id: String(AGODA_FIRST.booking),
        createdAt: at,
        lastAction: at,
        status: "ConfirmBooking",
        acknowledge: 0,
        arrival,
        departure: dayAfter(arrival, 1),
        adults: 2,
        profileId: "p-an",
        guestName: SEED_NAMES["p-an"] ?? "p-an",
        nightly: 90,
        currency: "USD",
    }
}

const sampleThread = (now: Date, booking: AgodaBooking): AgodaConversation => ({
    id: String(AGODA_FIRST.conversation),
    bookingId: booking.id,
    writableUntil: writableUntilOf(booking.departure),
    unread: { property: 1, guest: 0 },
    messages: [
        {
            id: String(AGODA_FIRST.message),
            sender: "guest",
            type: "free_text",
            content: AGODA_MESSAGES.vi["seed.guestQuestion"] ?? "",
            at: new Date(now.getTime() - HOUR_MS).toISOString(),
            attachmentIds: [],
            deliveryId: null,
        },
    ],
})

/** Shows the property as the shop's account at Agoda has it now: name, id, photo and address. */
export const agodaDress = (state: AgodaState, _shop: Opening["shop"], place: Opening["place"]): void => {
    state.propertyName = place?.name ?? ""
    state.propertyId = place?.fields.propertyId ?? ""
    state.propertyLogo = place?.logo ?? null
    state.propertyAddress = place?.address ?? ""
}

/** The data a shop starts with: one booking with a question of its guest in the sample, nothing from a file. */
export const agodaSeed = (now: Date, { shop, place, content }: Opening): AgodaState => {
    const bookings = content === "sample" ? [sampleBooking(now)] : []
    const state: AgodaState = {
        propertyName: "",
        propertyId: "",
        propertyLogo: null,
        propertyAddress: "",
        bookings,
        conversations: bookings.map((booking) => sampleThread(now, booking)),
        tokens: [],
    }
    agodaDress(state, shop, place)
    return state
}
