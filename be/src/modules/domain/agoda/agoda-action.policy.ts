import { AgodaErrorCode } from "./errors/agoda.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { AgodaBooking, AgodaState } from "./agoda.contracts"
import { AGODA_MESSAGES } from "./messages/agoda.messages"
import { pushHint } from "./agoda-booking-xml.policy"
import { bookRoom, dayAfter, nightsOf } from "./agoda-booking.policy"
import { addMessage, conversationOf, writableUntilOf } from "./agoda-chat.policy"
import { agodaInput, agodaRefused } from "./agoda-input.policy"
import { pushMessage } from "./agoda-webhook.policy"
import { agodaBookingSchema, agodaBookSchema, agodaChangeSchema, agodaMessageSchema } from "./agoda.schema"

type Context = SimulationContext<AgodaState>

const known = (context: Context, bookingId: string): AgodaBooking => {
    const booking = context.state.bookings.find(({ id }) => id === bookingId)
    if (!booking) throw agodaRefused("There is no booking with this id.", AgodaErrorCode.BookingMissing)
    return booking
}

const living = (context: Context, bookingId: string): AgodaBooking => {
    const booking = known(context, bookingId)
    if (booking.status === "CancelBooking")
        throw agodaRefused("This booking is already cancelled.", AgodaErrorCode.BookingCancelled)
    return booking
}

const done = (result: unknown, ...ids: ReadonlyArray<string | null>) => ({
    deliveryIds: ids.filter((id): id is string => id !== null),
    result,
})

const book = (input: unknown, context: Context) => {
    const shape = '{"profileId": text, "arrival"?: YYYY-MM-DD, "nights"?: number, "adults"?: number}'
    const body = agodaInput(input, agodaBookSchema, shape)
    if (!context.profiles.some((profile) => profile.id === body.profileId))
        throw agodaRefused("There is no such profile.", AgodaErrorCode.ProfileMissing)
    const booking = bookRoom(context, body)
    conversationOf(context, booking)
    return done(booking, pushHint(context, booking))
}

const change = (input: unknown, context: Context) => {
    const shape = '{"bookingId": text, "arrival"?: YYYY-MM-DD, "nights"?: number, "adults"?: number}'
    const body = agodaInput(input, agodaChangeSchema, shape)
    const booking = living(context, body.bookingId)
    const nights = body.nights ?? nightsOf(booking)
    booking.arrival = body.arrival ?? booking.arrival
    booking.departure = dayAfter(booking.arrival, nights)
    booking.adults = body.adults ?? booking.adults
    booking.status = "AmendBooking"
    booking.lastAction = context.now().toISOString()
    const conversation = conversationOf(context, booking)
    conversation.writableUntil = writableUntilOf(booking.departure)
    return done(booking, pushHint(context, booking))
}

const cancel = (input: unknown, context: Context) => {
    const { bookingId } = agodaInput(input, agodaBookingSchema, '{"bookingId": text}')
    const booking = living(context, bookingId)
    booking.status = "CancelBooking"
    booking.lastAction = context.now().toISOString()
    return done(booking, pushHint(context, booking))
}

const acknowledge = (input: unknown, context: Context) => {
    const { bookingId } = agodaInput(input, agodaBookingSchema, '{"bookingId": text}')
    const booking = known(context, bookingId)
    booking.acknowledge = 1
    return done(booking)
}

const messages = (input: unknown, context: Context) => {
    const shape = '{"bookingId": text, "text": text, "sender"?: guest|agoda|property}'
    const body = agodaInput(input, agodaMessageSchema, shape)
    const conversation = conversationOf(context, known(context, body.bookingId))
    const message = addMessage(context, conversation, { sender: body.sender ?? "guest", content: body.text })
    // what a person of the hotel writes in the app is read with the thread; no push of it is documented
    if (message.sender === "property") return done(message)
    message.deliveryId = pushMessage(context, conversation, message)
    return done(message, message.deliveryId)
}

/** What the guest, Agoda and a person of the hotel do. */
export const AGODA_ACTIONS: ReadonlyArray<SimulationAction<AgodaState>> = [
    {
        name: "book",
        summary: "A guest books a room of the hotel on Agoda.",
        input: agodaBookSchema,
        example: { profileId: "p-an", nights: 1, adults: 2 },
        run: book,
    },
    {
        name: "change",
        summary: "The guest changes the dates or the number of adults of a booking.",
        input: agodaChangeSchema,
        example: { bookingId: "800900100", nights: 2 },
        run: change,
    },
    {
        name: "cancel",
        summary: "The guest cancels a booking.",
        input: agodaBookingSchema,
        example: { bookingId: "800900100" },
        run: cancel,
    },
    {
        name: "acknowledge",
        summary: "The property confirms a booking in the partner portal; the API has no call for it.",
        input: agodaBookingSchema,
        example: { bookingId: "800900100" },
        run: acknowledge,
    },
    {
        name: "messages",
        summary: "The guest, Agoda, or a person of the hotel writes into the thread of a booking.",
        input: agodaMessageSchema,
        example: { bookingId: "800900100", text: AGODA_MESSAGES.vi["example.message"] ?? "" },
        run: messages,
    },
]
