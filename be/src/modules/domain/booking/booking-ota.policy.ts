import type { XmlNode } from "@modules/platform/xml"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingReservation } from "./booking.contracts"
import { bookingNights } from "./booking-date.policy"

const DECIMALS = 2
const CURRENCY = "VND"
const ID_SOURCE = "BOOKING.COM"
const TOKEN_TYPE = "18"

/** The price of the stay, in the smallest unit the answers count in. */
export const bookingTotal = ({ room }: BookingReservation): number =>
    bookingNights(room.arrival, room.departure).length * room.nightly

const amount = (name: string, cents: number): XmlNode => ({
    name,
    attributes: { AmountAfterTax: cents, DecimalPlaces: DECIMALS, CurrencyCode: CURRENCY },
})

const roomStay = (state: BookingStore, reservation: BookingReservation): XmlNode => {
    const { room, guest } = reservation
    const rates = bookingNights(room.arrival, room.departure).map((night) => ({
        name: "RoomRate",
        attributes: { EffectiveDate: night, RatePlanCode: room.ratePlan },
        children: [{ name: "Rates", children: [{ name: "Rate", children: [amount("Total", room.nightly)] }] }],
    }))
    const description = {
        name: "RoomDescription",
        attributes: { Name: room.name },
        children: [{ name: "MaxChildren", text: 0 }],
    }
    const type = { name: "RoomType", attributes: { RoomTypeCode: room.typeCode }, children: [description] }
    return {
        name: "RoomStay",
        attributes: { IndexNumber: 1 },
        children: [
            { name: "RoomTypes", children: [type] },
            { name: "RoomRates", children: rates },
            { name: "GuestCounts", children: [{ name: "GuestCount", attributes: { Count: room.guests } }] },
            { name: "TimeSpan", attributes: { Start: room.arrival, End: room.departure } },
            amount("Total", bookingTotal(reservation)),
            { name: "BasicPropertyInfo", attributes: { HotelCode: state.propertyId } },
            { name: "ResGuestRPHs", children: [{ name: "ResGuestRPH", attributes: { RPH: 1 } }] },
            { name: "Comment", text: `${guest.givenName} ${guest.surname}` },
        ],
    }
}

const customer = (children: ReadonlyArray<XmlNode>): XmlNode => ({
    name: "Profiles",
    children: [
        {
            name: "ProfileInfo",
            children: [{ name: "Profile", children: [{ name: "Customer", children }] }],
        },
    ],
})

const globalInfo = (reservation: BookingReservation, isTokenAsked: boolean): XmlNode => {
    const { guest, id, createdAt, responseToken } = reservation
    const token = {
        name: "HotelReservationID",
        attributes: { ResID_Value: responseToken, ResID_Source: ID_SOURCE, ResID_Type: TOKEN_TYPE },
    }
    const booking = { name: "HotelReservationID", attributes: { ResID_Value: id, ResID_Date: createdAt.slice(0, 19) } }
    const name = {
        name: "PersonName",
        children: [
            { name: "GivenName", text: guest.givenName },
            { name: "Surname", text: guest.surname },
        ],
    }
    const address = { name: "Address", children: [{ name: "CountryName", attributes: { Code: guest.countryCode } }] }
    return {
        name: "ResGlobalInfo",
        children: [
            amount("Total", bookingTotal(reservation)),
            { name: "HotelReservationIDs", children: [booking, isTokenAsked ? token : undefined] },
            customer([name, { name: "Email", text: guest.email }, address]),
        ],
    }
}

const elementOf = (
    state: BookingStore,
    reservation: BookingReservation,
    isTokenAsked: boolean,
    status: string | undefined,
): XmlNode => {
    const { guest } = reservation
    const person = {
        name: "PersonName",
        children: [{ name: "Surname", text: `${guest.givenName} ${guest.surname}` }],
    }
    return {
        name: status === undefined ? "HotelReservation" : "HotelResModify",
        attributes: { ResStatus: status },
        children: [
            { name: "RoomStays", children: [roomStay(state, reservation)] },
            {
                name: "ResGuests",
                children: [{ name: "ResGuest", attributes: { ResGuestRPH: 1 }, children: [customer([person])] }],
            },
            globalInfo(reservation, isTokenAsked),
        ],
    }
}

/** The new reservations of an `OTA_HotelResNotif` answer. */
export const otaNew = (
    state: BookingStore,
    reservations: ReadonlyArray<BookingReservation>,
    isTokenAsked: boolean,
): XmlNode => ({
    name: "HotelReservations",
    children: reservations.map((reservation) => elementOf(state, reservation, isTokenAsked, undefined)),
})

/**
 * The changed and cancelled reservations of an `OTA_HotelResModifyNotif` answer. guess: how OTA XML marks a cancellation
 * was not found, so `ResStatus` says `Modified` or `Cancelled`.
 */
export const otaModified = (
    state: BookingStore,
    reservations: ReadonlyArray<BookingReservation>,
    isTokenAsked: boolean,
): XmlNode => ({
    name: "HotelResModifies",
    children: reservations.map((reservation) =>
        elementOf(state, reservation, isTokenAsked, reservation.status === "cancelled" ? "Cancelled" : "Modified"),
    ),
})
