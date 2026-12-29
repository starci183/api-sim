import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation"
import type { AgodaBooking, AgodaConversation, AgodaState } from "./agoda.contracts"
import { dayAfter } from "./agoda-booking.policy"
import { AGODA_FIRST, writableUntilOf } from "./agoda-chat.policy"
import { AGODA_MESSAGES } from "./messages/agoda.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const HOUR_MS = 3_600_000
/** The shop the simulator is built with, whose property id is fixed. */
const SAMPLE_SHOP = "tiem-mau"
const SAMPLE_PROPERTY = "5550001"
/** A property id may not start with a zero, so the digits of another shop follow this one. */
const PROPERTY_HEAD = "1"
const PROPERTY_DIGITS = 6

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

/** Shows the shop as it is now: the name of its property and the id it is reached with. */
export const agodaDress = (state: AgodaState, { id, name }: Opening["shop"]): void => {
    const made = `${PROPERTY_HEAD}${numberFrom(PROPERTY_DIGITS, "agoda-property", id)}`
    state.propertyId = id === SAMPLE_SHOP ? SAMPLE_PROPERTY : made
    state.propertyName = name
}

/** The data a shop starts with: one booking with a question of its guest in the sample, nothing from a file. */
export const agodaSeed = (now: Date, { shop, content }: Opening): AgodaState => {
    const bookings = content === "sample" ? [sampleBooking(now)] : []
    const state: AgodaState = {
        propertyId: "",
        propertyName: "",
        bookings,
        conversations: bookings.map((booking) => sampleThread(now, booking)),
        tokens: [],
    }
    agodaDress(state, shop)
    return state
}
