import { TravelokaErrorCode } from "./errors/traveloka.error"
import { lodgingDay, lodgingDone, lodgingNights } from "@modules/domain/lodging"
import type { SimulationAction, SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import { travelokaBooked, travelokaCancelled, travelokaLooked, travelokaModified } from "./traveloka-event.policy"
import { travelokaInput, travelokaRefused } from "./traveloka-input.policy"
import { travelokaSoldOut } from "./traveloka-stock.policy"
import type { TravelokaBooking, TravelokaState, TravelokaStay } from "./traveloka.contracts"
import {
    travelokaBookingSchema,
    travelokaCancelSchema,
    travelokaChangeSchema,
    travelokaLookSchema,
    type TravelokaLookBody,
    type TravelokaWhichBody,
} from "./traveloka.schema"
import { TRAVELOKA_MESSAGES } from "./messages/traveloka.messages"

const DAY_MS = 86_400_000
const LEAD_DAYS = 14
const FIRST_BOOKING = 9_900_000_000

/** The stay a traveller asks for, two weeks ahead. */
const stayOf = (context: SimulationContext<TravelokaState>, body: TravelokaLookBody): TravelokaStay => {
    if (!context.profiles.some((profile) => profile.id === body.profileId))
        throw travelokaRefused("There is no such profile.", TravelokaErrorCode.ProfileMissing)
    const roomTypeCode = body.roomTypeCode ?? "501"
    const room = context.state.rooms.find((each) => each.roomTypeCode === roomTypeCode)
    const arrival = context.now().getTime() + LEAD_DAYS * DAY_MS
    return {
        checkIn: lodgingDay(arrival),
        checkOut: lodgingDay(arrival + (body.nights ?? 2) * DAY_MS),
        rooms: body.rooms ?? 1,
        adults: body.adults ?? 2,
        roomTypeCode,
        ratePlanCode: room?.ratePlans[0]?.code ?? "",
        request: body.request ?? "",
    }
}

const openBooking = (context: SimulationContext<TravelokaState>, bookingId: string): TravelokaBooking => {
    const booking = context.state.bookings.find((each) => each.id === bookingId)
    if (!booking) throw travelokaRefused("There is no booking with this id.", TravelokaErrorCode.BookingMissing)
    if (booking.status === "Cancel")
        throw travelokaRefused("This booking was cancelled.", TravelokaErrorCode.BookingCancelled)
    return booking
}

/** The booking a traveller means: the one named, or their newest that still stands. */
const bookingOf = (
    context: SimulationContext<TravelokaState>,
    { bookingId, profileId }: TravelokaWhichBody,
): TravelokaBooking => {
    if (bookingId !== undefined) return openBooking(context, bookingId)
    const newest = context.state.bookings.find((each) => each.profileId === profileId && each.status !== "Cancel")
    return openBooking(context, newest?.id ?? "")
}

const shape = '{"profileId": text, "roomTypeCode"?: text, "nights"?: number, "rooms"?: number, "adults"?: number}'

const book = (input: unknown, context: SimulationContext<TravelokaState>): SimulationActionResult => {
    const body = travelokaInput(input, travelokaLookSchema, shape)
    const stay = stayOf(context, body)
    const soldOut = travelokaSoldOut(context.state, stay)
    if (soldOut !== "") throw travelokaRefused(soldOut, TravelokaErrorCode.StayUnavailable)
    const booking: TravelokaBooking = {
        id: String(context.nextNumber("reservation", FIRST_BOOKING)),
        profileId: body.profileId,
        guestName: context.profiles.find((each) => each.id === body.profileId)?.name ?? "",
        stay,
        status: "Commit",
        createdAt: context.now().toISOString(),
    }
    context.state.bookings.unshift(booking)
    return lodgingDone([travelokaBooked(context, booking)], booking)
}

const change = (input: unknown, context: SimulationContext<TravelokaState>): SimulationActionResult => {
    const body = travelokaInput(
        input,
        travelokaChangeSchema,
        '{"bookingId"?: text, "profileId"?: text, "nights"?: number}',
    )
    const booking = bookingOf(context, body)
    const start = Date.parse(`${booking.stay.checkIn}T00:00:00Z`)
    const booked = lodgingNights(booking.stay.checkIn, booking.stay.checkOut).length
    booking.stay = {
        ...booking.stay,
        checkOut: lodgingDay(start + (body.nights ?? booked + 1) * DAY_MS),
        request: body.request ?? booking.stay.request,
    }
    booking.status = "Modify"
    return lodgingDone([travelokaModified(context, booking)], booking)
}

const cancel = (input: unknown, context: SimulationContext<TravelokaState>): SimulationActionResult => {
    const body = travelokaInput(input, travelokaCancelSchema, '{"bookingId"?: text, "profileId"?: text}')
    const booking = bookingOf(context, body)
    booking.status = "Cancel"
    return lodgingDone([travelokaCancelled(context, booking)], booking)
}

const repeat = (input: unknown, context: SimulationContext<TravelokaState>): SimulationActionResult => {
    const body = travelokaInput(input, travelokaBookingSchema, '{"bookingId": text}')
    const booking = openBooking(context, body.bookingId)
    return lodgingDone([travelokaBooked(context, booking)], booking)
}

const check = (input: unknown, context: SimulationContext<TravelokaState>): SimulationActionResult => {
    const body = travelokaInput(input, travelokaLookSchema, shape)
    const stay = stayOf(context, body)
    return lodgingDone([travelokaLooked(context, stay)], stay)
}

/** What a traveller does at Traveloka. */
export const TRAVELOKA_ACTIONS: ReadonlyArray<SimulationAction<TravelokaState>> = [
    {
        name: "book",
        summary: "A traveller books a room of the hotel on Traveloka.",
        input: travelokaLookSchema,
        example: { profileId: "p-an", roomTypeCode: "501", nights: 2 },
        run: book,
    },
    {
        name: "change",
        summary: "A traveller changes a booking.",
        input: travelokaChangeSchema,
        example: { bookingId: "the id of a booking", request: TRAVELOKA_MESSAGES.vi["seed.guestRequest"] ?? "" },
        run: change,
    },
    {
        name: "cancel",
        summary: "A traveller cancels a booking.",
        input: travelokaCancelSchema,
        example: { bookingId: "the id of a booking" },
        run: cancel,
    },
    {
        name: "repeat",
        summary: "Traveloka sends a booking again.",
        input: travelokaBookingSchema,
        example: { bookingId: "the id of a booking" },
        run: repeat,
    },
    {
        name: "check-availability",
        summary: "A traveller looks at a room, and Traveloka asks the hotel.",
        input: travelokaLookSchema,
        example: { profileId: "p-an", roomTypeCode: "501" },
        run: check,
    },
]
