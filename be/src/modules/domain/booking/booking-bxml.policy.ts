import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { readXml, writeXml, xmlText, type XmlNode } from "@modules/platform/xml"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingReservation } from "./booking.contracts"
import { bookingXmlFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"
import { bookingDay, bookingNights } from "./booking-date.policy"
import { bookingTotal } from "./booking-ota.policy"
import { isChangedSince } from "./booking-reservation.policy"

const BODY_MAX = 16_384
const CENTS = 100

type Context = SimulationContext<BookingStore>

const text = (name: string, value: string | number): XmlNode => ({ name, text: value })

const reservationOf = (state: BookingStore, reservation: BookingReservation): XmlNode => {
    const { room, guest, createdAt } = reservation
    const total = bookingTotal(reservation) / CENTS
    const prices = bookingNights(room.arrival, room.departure).map((date) => ({
        name: "price",
        attributes: { date, rate_id: room.ratePlan },
        text: room.nightly / CENTS,
    }))
    return {
        name: "reservation",
        children: [
            text("id", reservation.id),
            text("status", reservation.status),
            text("date", bookingDay(new Date(createdAt))),
            text("time", createdAt.slice(11, 19)),
            text("hotel_id", state.propertyId),
            text("currencycode", "VND"),
            text("totalprice", total),
            {
                name: "customer",
                children: [
                    text("first_name", guest.givenName),
                    text("last_name", guest.surname),
                    text("countrycode", guest.countryCode.toLowerCase()),
                ],
            },
            {
                name: "room",
                children: [
                    text("id", room.typeCode),
                    text("roomreservation_id", room.roomReservationId),
                    text("arrival_date", room.arrival),
                    text("departure_date", room.departure),
                    text("guest_name", `${guest.givenName} ${guest.surname}`),
                    ...prices,
                    text("totalprice", total),
                ],
            },
        ],
    }
}

const pull = ({ rawBody }: SimulationRequest, context: Context): SimulationResponse => {
    const at = context.now()
    const read = rawBody.length === 0 ? null : readXml(rawBody, { maxBytes: BODY_MAX })
    if (read && !read.ok) return bookingXmlFailure(400, `The body cannot be read: ${read.reason}`, at)
    const property = xmlText(read?.root, "hotel_id")
    if (property !== "" && property !== String(context.state.propertyId))
        return bookingXmlFailure(403, "No access to the property", at)
    const since = xmlText(read?.root, "last_change")
    const limit = Number(xmlText(read?.root, "limit")) || context.state.reservations.length
    const chosen = context.state.reservations
        .filter((reservation) => isChangedSince(reservation, since))
        .slice(0, limit)
    return {
        status: 200,
        headers: { "content-type": "application/xml; charset=utf-8" },
        body: writeXml({
            name: "reservations",
            children: chosen.map((reservation) => reservationOf(context.state, reservation)),
        }),
    }
}

/** The B.XML pull: every kind of reservation, with no acknowledgement. */
export const BOOKING_BXML_ROUTE: SimulationRoute<BookingStore> = bookingRoute("POST", "/hotels/xml/reservations", pull)
