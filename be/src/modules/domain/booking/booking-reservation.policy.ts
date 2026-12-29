import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { XmlNode } from "@modules/platform/xml"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingQueue, BookingReservation } from "./booking.contracts"
import { bookingXml, bookingXmlFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"
import { otaModified, otaNew } from "./booking-ota.policy"

const LIMIT_MIN = 10
const LIMIT_MAX = 200

type Context = SimulationContext<BookingStore>

/** What the two queues differ in. */
interface Feed {
    readonly queue: BookingQueue
    readonly path: string
    readonly root: string
    readonly body: typeof otaNew
}

const NEW_FEED: Feed = {
    queue: "new",
    path: "/hotels/ota/OTA_HotelResNotif",
    root: "OTA_HotelResNotifRQ",
    body: otaNew,
}
const MODIFY_FEED: Feed = {
    queue: "modify",
    path: "/hotels/ota/OTA_HotelResModifyNotif",
    root: "OTA_HotelResModifyNotifRQ",
    body: otaModified,
}

const limitOf = (value: string | null): number => {
    const asked = Number(value ?? LIMIT_MAX)
    return Number.isFinite(asked) ? Math.min(LIMIT_MAX, Math.max(LIMIT_MIN, asked)) : LIMIT_MAX
}

/** True for a reservation a `last_change` of the call leaves in; guess: the time is read as UTC, not Amsterdam. */
export const isChangedSince = ({ changedAt }: BookingReservation, since: string | null): boolean =>
    !since || changedAt.slice(0, 19).replace("T", " ") >= since

const pulled = ({ query }: SimulationRequest, context: Context, feed: Feed): SimulationResponse => {
    const at = context.now()
    const properties = query.get("hotel_ids")?.split(",")
    if (properties && !properties.includes(String(context.state.propertyId)))
        return bookingXmlFailure(403, "No access to the property", at)
    const id = query.get("id")
    const known = context.state.reservations
    if (id !== null && !known.some((reservation) => reservation.id === id))
        return bookingXmlFailure(404, "Reservation not found", at)
    // A named reservation is for recovery: it is answered even once acknowledged.
    const waiting = known.filter((one) => (id === null ? one.ackPending === feed.queue : one.id === id))
    const chosen = waiting
        .filter((one) => isChangedSince(one, query.get("last_change")))
        .slice(0, limitOf(query.get("limit")))
    const isTokenAsked = context.settings.values.strictAck === "true"
    const body: XmlNode = feed.body(context.state, chosen, isTokenAsked)
    return bookingXml(feed.root, at, [body])
}

/** The two pulls of the OTA form. */
export const BOOKING_PULL_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = [NEW_FEED, MODIFY_FEED].map((feed) =>
    bookingRoute("GET", feed.path, (request, context) => pulled(request, context, feed)),
)
