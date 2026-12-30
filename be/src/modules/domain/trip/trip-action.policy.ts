import { TripErrorCode } from "./errors/trip.error"
import { lodgingDay, lodgingDone } from "@modules/domain/lodging"
import type { SimulationAction, SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import { tripAddMessage, tripChatGone, tripChatOf } from "./trip-chat.policy"
import { tripCancelled, tripChanged, tripCreated, tripGuestMessage } from "./trip-event.policy"
import { tripInput, tripRefused } from "./trip-input.policy"
import type { TripBooking, TripState } from "./trip.contracts"
import {
    tripBookSchema,
    tripCancelSchema,
    tripChangeSchema,
    tripCloseSchema,
    tripConfirmSchema,
    tripMessageSchema,
    tripRepeatSchema,
    type TripWhichBody,
} from "./trip.schema"
import { TRIP_MESSAGES } from "./messages/trip.messages"

const DAY_MS = 86_400_000
// the simulator books two weeks ahead
const LEAD_DAYS = 14

const known = (context: SimulationContext<TripState>, profileId: string): void => {
    if (!context.profiles.some((profile) => profile.id === profileId))
        throw tripRefused("There is no such profile.", TripErrorCode.ProfileMissing)
}

/** The booking an action names, which must not be cancelled already. */
const openBooking = (context: SimulationContext<TripState>, reservationId: string): TripBooking => {
    const booking = context.state.bookings.find((each) => each.tripReservationId === reservationId)
    if (!booking) throw tripRefused("There is no booking with this id.", TripErrorCode.BookingMissing)
    if (booking.status === "Cancelled") throw tripRefused("This booking was cancelled.", TripErrorCode.BookingCancelled)
    return booking
}

const book = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const shape = '{"profileId": text, "roomTypeCode"?: text, "nights"?: number, "rooms"?: number, "adults"?: number}'
    const body = tripInput(input, tripBookSchema, shape)
    known(context, body.profileId)
    const arrival = context.now().getTime() + LEAD_DAYS * DAY_MS
    const first = 880_000_100
    const booking: TripBooking = {
        tripReservationId: String(context.nextNumber("reservation", first)),
        profileId: body.profileId,
        guestName: context.profiles.find((each) => each.id === body.profileId)?.name ?? "",
        stay: {
            checkIn: lodgingDay(arrival),
            checkOut: lodgingDay(arrival + (body.nights ?? 2) * DAY_MS),
            rooms: body.rooms ?? 1,
            adults: body.adults ?? 2,
            roomTypeCode: body.roomTypeCode ?? "DLX",
            remark: body.remark ?? "",
        },
        status: "Pending",
        supplierReservationId: "",
        hotelConfirmationNo: "",
        audit: null,
        createdAt: context.now().toISOString(),
    }
    context.state.bookings.unshift(booking)
    return lodgingDone([tripCreated(context, booking)], booking)
}

/** The booking a traveller means: the one named, or their newest that still stands. */
const bookingOf = (context: SimulationContext<TripState>, { reservationId, profileId }: TripWhichBody): TripBooking => {
    if (reservationId !== undefined) return openBooking(context, reservationId)
    const newest = context.state.bookings.find((each) => each.profileId === profileId && each.status !== "Cancelled")
    return openBooking(context, newest?.tripReservationId ?? "")
}

const change = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const shape =
        '{"reservationId"?: text, "profileId"?: text, "hard"?: true or false, "nights"?: number, "remark"?: text}'
    const body = tripInput(input, tripChangeSchema, shape)
    const booking = bookingOf(context, body)
    const hard = body.hard === true
    if (hard) {
        const start = Date.parse(`${booking.stay.checkIn}T00:00:00Z`)
        const booked = Math.round((Date.parse(`${booking.stay.checkOut}T00:00:00Z`) - start) / DAY_MS)
        booking.stay = { ...booking.stay, checkOut: lodgingDay(start + (body.nights ?? booked + 1) * DAY_MS) }
    }
    if (body.remark !== undefined) booking.stay = { ...booking.stay, remark: body.remark }
    return lodgingDone([tripChanged(context, booking, hard)], booking)
}

const cancel = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const shape = '{"reservationId"?: text, "profileId"?: text, "penalty"?: number, "outsidePolicy"?: true or false}'
    const body = tripInput(input, tripCancelSchema, shape)
    const booking = bookingOf(context, body)
    // the hotel has the last word: the booking stands until its answer, at once or by the status report
    booking.cancelAsked = true
    const terms = { penalty: body.penalty ?? 0, outsidePolicy: body.outsidePolicy === true }
    return lodgingDone([tripCancelled(context, booking, terms)], booking)
}

const repeat = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const body = tripInput(input, tripRepeatSchema, '{"reservationId": text}')
    const booking = openBooking(context, body.reservationId)
    return lodgingDone([tripCreated(context, booking)], booking)
}

/** A booking the hotel has not answered yet. */
const waiting = (context: SimulationContext<TripState>, reservationId: string): TripBooking => {
    const booking = openBooking(context, reservationId)
    if (booking.status !== "Pending" && booking.status !== "OnHold")
        throw tripRefused("This booking has been answered already.", TripErrorCode.BookingAnswered)
    return booking
}

const confirm = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const body = tripInput(input, tripConfirmSchema, '{"reservationId": text, "confirmationNo": text}')
    const booking = waiting(context, body.reservationId)
    booking.status = "Reserved"
    booking.hotelConfirmationNo = body.confirmationNo
    return lodgingDone([], booking)
}

const reject = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const body = tripInput(input, tripRepeatSchema, '{"reservationId": text}')
    const booking = waiting(context, body.reservationId)
    booking.status = "Failed"
    return lodgingDone([], booking)
}

const messages = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const shape = '{"profileId": text, "text"?: text, "reservationId"?: text}'
    const body = tripInput(input, tripMessageSchema, shape)
    known(context, body.profileId)
    const chat = tripChatOf(context, body.profileId, body.reservationId ?? "", "guest")
    const sample = TRIP_MESSAGES.vi["example.message"] ?? ""
    const text = body.text === undefined || body.text === "" ? sample : body.text
    const message = tripAddMessage(context, chat, { from: "Guest", type: 0, content: { text } })
    return lodgingDone([tripGuestMessage(context, chat, message)], { chatGroupId: chat.chatGroupId, message })
}

const closeChat = (input: unknown, context: SimulationContext<TripState>): SimulationActionResult => {
    const body = tripInput(input, tripCloseSchema, '{"chatGroupId": text}')
    const chat = context.state.chats.find((each) => each.chatGroupId === body.chatGroupId)
    if (!chat || tripChatGone(chat, context.now().getTime()))
        throw tripRefused("This chat is not open.", TripErrorCode.ChatClosed)
    const tip = TRIP_MESSAGES.vi["seed.closeTip"] ?? ""
    const content = { operator: "TripCustomerService", tip, content: [] }
    const message = tripAddMessage(context, chat, { from: "System", type: 1003, content })
    chat.closed = true
    return lodgingDone([tripGuestMessage(context, chat, message)], chat)
}

/** What a traveller or Trip.com's service does. */
export const TRIP_ACTIONS: ReadonlyArray<SimulationAction<TripState>> = [
    {
        name: "book",
        summary: "A traveller books a room of the hotel on Trip.com.",
        input: tripBookSchema,
        example: { profileId: "p-an", roomTypeCode: "DLX", nights: 2 },
        run: book,
    },
    {
        name: "change",
        summary: "A traveller changes a booking.",
        input: tripChangeSchema,
        example: { reservationId: "880000100", remark: TRIP_MESSAGES.vi["seed.guestRemark"] ?? "" },
        run: change,
    },
    {
        name: "cancel",
        summary: "A traveller cancels a booking.",
        input: tripCancelSchema,
        example: { reservationId: "880000100" },
        run: cancel,
    },
    {
        name: "repeat",
        summary: "Trip.com sends a booking again, as it does when it saw no answer.",
        input: tripRepeatSchema,
        example: { reservationId: "880000100" },
        run: repeat,
    },
    {
        name: "confirm",
        summary: "The hotel confirms a waiting booking in eBooking, with its own confirmation number.",
        input: tripConfirmSchema,
        example: { reservationId: "the id of a waiting booking", confirmationNo: "H-1002" },
        run: confirm,
    },
    {
        name: "reject",
        summary: "The hotel rejects a waiting booking in eBooking.",
        input: tripRepeatSchema,
        example: { reservationId: "the id of a waiting booking" },
        run: reject,
    },
    {
        name: "messages",
        summary: "A traveller writes to the hotel.",
        input: tripMessageSchema,
        example: { profileId: "p-an", text: TRIP_MESSAGES.vi["example.message"] ?? "" },
        run: messages,
    },
    {
        name: "close-chat",
        summary: "Trip.com's customer service closes a chat.",
        input: tripCloseSchema,
        example: { chatGroupId: "the id of an open chat" },
        run: closeChat,
    },
]
