import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { childOf, childrenOf, pathOf, readXml, type XmlElement } from "@modules/platform/xml"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingQueue, BookingReservation } from "./booking.contracts"
import { bookingXml, bookingXmlFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"
import { matchesBookingSecret } from "./booking-token.policy"

const BODY_MAX = 262_144
const TOKEN_SOURCE = "BOOKING.COM"

type Context = SimulationContext<BookingStore>

/** What the two acknowledgements differ in. */
interface Kind {
    readonly queue: BookingQueue
    readonly path: string
    readonly root: string
    readonly list: string
    readonly item: string
}

const KINDS: ReadonlyArray<Kind> = [
    {
        queue: "new",
        path: "/hotels/ota/OTA_HotelResNotif",
        root: "OTA_HotelResNotifRS",
        list: "HotelReservations",
        item: "HotelReservation",
    },
    {
        queue: "modify",
        path: "/hotels/ota/OTA_HotelResModifyNotif",
        root: "OTA_HotelResModifyNotifRS",
        list: "HotelResModifies",
        item: "HotelResModify",
    },
]

/** One reservation an acknowledgement names, with the response token when it sends one. */
interface Acked {
    readonly id: string
    readonly token: string | null
}

const ackedOf = (element: XmlElement): Acked => {
    const ids = childrenOf(pathOf(element, "ResGlobalInfo", "HotelReservationIDs"), "HotelReservationID")
    const isToken = ({ attributes }: XmlElement): boolean => attributes.ResID_Source === TOKEN_SOURCE
    return {
        id: ids.find((one) => !isToken(one))?.attributes.ResID_Value ?? "",
        token: ids.find((one) => isToken(one))?.attributes.ResID_Value ?? null,
    }
}

/** The HTTP status that refuses one acknowledged reservation, or null when it is taken. */
const refusalOf = (
    reservation: BookingReservation | undefined,
    { token }: Acked,
    kind: Kind,
    isTokenAsked: boolean,
): readonly [number, string] | null => {
    if (!reservation) return [404, "Reservation not found"]
    if (reservation.ackPending !== kind.queue) return [400, "Not the latest message, or the wrong endpoint"]
    if (isTokenAsked && !matchesBookingSecret(token ?? "", reservation.responseToken))
        return [409, "The response token does not match"]
    return null
}

const acknowledged = (request: SimulationRequest, context: Context, kind: Kind): SimulationResponse => {
    const at = context.now()
    const read = readXml(request.rawBody, { maxBytes: BODY_MAX })
    const namespace = read.ok ? read.root.attributes.xmlns : undefined
    const refuse = (status: number, message: string) => bookingXmlFailure(status, message, at, kind.root, namespace)
    const accept = () => bookingXml(kind.root, at, [{ name: "Success" }], 200, namespace)
    if (!read.ok) return refuse(400, `The body cannot be read: ${read.reason}`)
    if (read.root.name !== kind.root) return refuse(400, `The root element must be ${kind.root}`)
    // An `Errors` answer says the app could not take them: they stay in the queue.
    if (childOf(read.root, "Errors")) return accept()
    const acked = childrenOf(childOf(read.root, kind.list), kind.item).map((element) => ackedOf(element))
    if (acked.length === 0) return refuse(400, "No reservation is named")
    const isTokenAsked = context.settings.values.strictAck === "true"
    const taken: Array<BookingReservation> = []
    for (const one of acked) {
        const reservation = context.state.reservations.find(({ id }) => id === one.id)
        const refusal = refusalOf(reservation, one, kind, isTokenAsked)
        if (refusal) return refuse(...refusal)
        if (reservation) taken.push(reservation)
    }
    for (const reservation of taken) reservation.ackPending = null
    return accept()
}

/** The two acknowledgements; nothing is taken unless every reservation named can be. */
export const BOOKING_ACK_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = KINDS.map((kind) =>
    bookingRoute("POST", kind.path, (request, context) => acknowledged(request, context, kind)),
)
