import type { SimulationContext, SimulationDeliveryId, SimulationProfile } from "@modules/platform/simulation-vendor"
import { writeXml, type XmlNode } from "@modules/platform/xml"
import type { AgodaBooking, AgodaState } from "./agoda.contracts"
import { AGODA_MESSAGES } from "./messages/agoda.messages"
import { dayAfter, nightsOf } from "./agoda-booking.policy"
import { AGODA_EVENT } from "./agoda-webhook.policy"

const ZONE_MS = 7 * 3_600_000

/** An instant as Agoda writes it, in the time zone of the hotel. */
export const stampOf = (iso: string): string =>
    `${new Date(Date.parse(iso) + ZONE_MS).toISOString().slice(0, 19)}+07:00`

/** The attributes a booking has in a list and in a hint. */
export const bookingLine = (booking: AgodaBooking): Record<string, string> => ({
    booking_id: booking.id,
    booking_date: stampOf(booking.createdAt),
    last_action: stampOf(booking.lastAction),
    arrival: booking.arrival,
    departure: booking.departure,
    status: booking.status,
})

const amount = (value: number): string => value.toFixed(2)

/** The guest's name in two parts: the given name is the last word of a Vietnamese name. */
const namesOf = (profile: SimulationProfile | undefined): Readonly<Record<string, string>> => {
    const words = (profile?.name ?? "").split(" ").filter((word) => word !== "")
    return { first_name: words.at(-1) ?? "", last_name: words.slice(0, -1).join(" ") }
}

const pricesOf = (booking: AgodaBooking): XmlNode => {
    const cancelled = booking.status === "CancelBooking"
    const total = cancelled ? "0.0" : amount(booking.nightly * nightsOf(booking))
    const night = (index: number) => ({
        name: "price",
        attributes: {
            date: dayAfter(booking.arrival, index),
            sell_inclusive_amt: cancelled ? "0.0" : amount(booking.nightly),
            type: cancelled ? "Cancellation" : "Room",
        },
    })
    return {
        name: "prices",
        attributes: { currency: booking.currency, sell_inclusive_amt: total },
        children: cancelled ? [night(0)] : Array.from({ length: nightsOf(booking) }, (_, index) => night(index)),
    }
}

/** One booking with everything `GetBookingDetail` answers, without the phone and the card Agoda leaves out. */
export const bookingDetail = (context: SimulationContext<AgodaState>, booking: AgodaBooking): XmlNode => ({
    name: "booking",
    attributes: {
        property_id: context.settings.values.propertyId,
        property_name: context.state.propertyName,
        ...bookingLine(booking),
        acknowledge: String(booking.acknowledge),
        room_id: "7000001",
        room_type: AGODA_MESSAGES.vi["seed.roomType"] ?? "",
        channel_id: "1",
        channel_name: "Retail",
        rateplan_id: "900001",
        rateplan_name: AGODA_MESSAGES.vi["seed.ratePlan"] ?? "",
        room_count: "1",
        adults: String(booking.adults),
        children: "0",
        extrabeds: "0",
        cxl_code: "1D1N_1N",
    },
    children: [
        {
            name: "customer",
            attributes: {
                ...namesOf(context.profiles.find(({ id }) => id === booking.profileId)),
                nationality: "Vietnam",
            },
        },
        { name: "requests", children: [{ name: "request", attributes: { request_name: "NonSmoke" } }] },
        pricesOf(booking),
        { name: "paymentmodel", text: "2" },
    ],
})

/** The push that tells the app a booking changed; null when the hotel set no address for it. */
export const pushHint = (context: SimulationContext<AgodaState>, booking: AgodaBooking): SimulationDeliveryId => {
    const url = context.settings.values.bookingHintUrl ?? ""
    if (url === "") return null
    const payload = writeXml({
        name: "request",
        attributes: { timestamp: String(context.now().getTime()) },
        children: [
            {
                name: "property",
                attributes: { id: context.settings.values.propertyId },
                children: [{ name: "bookings", children: [{ name: "booking", attributes: bookingLine(booking) }] }],
            },
        ],
    })
    return context.emit({ type: AGODA_EVENT.hint, payload, url, headers: { "content-type": "text/xml" } })
}
