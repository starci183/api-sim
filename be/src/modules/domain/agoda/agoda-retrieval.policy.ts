import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { childOf, childrenOf, readXml, writeXml, type XmlElement, type XmlNode } from "@modules/platform/xml"
import type { AgodaBooking, AgodaState } from "./agoda.contracts"
import { bookingDetail, bookingLine } from "./agoda-booking-xml.policy"
import { hasLivingToken } from "./agoda-token.policy"

const MAX_BYTES = 1_048_576
const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
const MAX_AGE_DAYS = 740
const MAX_LIST_DAYS = 90
const MAX_RECENT_MINUTES = 60
const MAX_PROPERTIES = 5
const MAX_IDS = 50
/** The number of each call, as `<request type>` carries it. */
const CALL = { list: "3", detail: "4", recent: "9" } as const

const xml = (body: string): SimulationResponse => ({
    status: 200,
    headers: { "content-type": "text/xml; charset=utf-8" },
    body,
})

const result = (context: SimulationContext<AgodaState>, children: ReadonlyArray<XmlNode>) =>
    xml(writeXml({ name: "result", attributes: { timestamp: String(context.now().getTime()) }, children }))

const failure = (context: SimulationContext<AgodaState>, code: string, description: string): SimulationResponse =>
    result(context, [{ name: "errors", children: [{ name: "error", attributes: { code, description } }] }])

/** Refusals the documents do not number take 9001. */
const invalid = (context: SimulationContext<AgodaState>, description: string): SimulationResponse =>
    failure(context, "9001", description)

const zoneOf = (stamp: string): string => /(Z|[+-]\d{2}:\d{2})$/.exec(stamp)?.[1] ?? ""

interface Window {
    readonly from: number
    readonly to: number
}

/** The window of a list call, or the answer that refuses it. */
const windowOf = (
    context: SimulationContext<AgodaState>,
    criteria: XmlElement,
    recent: boolean,
): Window | SimulationResponse => {
    const start = criteria.attributes.from ?? ""
    const end = criteria.attributes.to ?? ""
    const from = Date.parse(start)
    const to = Date.parse(end)
    if (Number.isNaN(from) || Number.isNaN(to)) return invalid(context, "From date and To date are required")
    if (from > to) return failure(context, "1101", "From date cannot be later than To date")
    if (context.now().getTime() - from > MAX_AGE_DAYS * DAY_MS)
        return failure(context, recent ? "11101" : "4101", "From date is older than 740 days")
    if (recent)
        return to - from > MAX_RECENT_MINUTES * MINUTE_MS
            ? failure(context, "11105", "The date range is longer than 60 minutes")
            : { from, to }
    if (to - from > MAX_LIST_DAYS * DAY_MS) return failure(context, "4102", "The date range is longer than 90 days")
    if (zoneOf(start) !== zoneOf(end)) return failure(context, "4103", "From and To have different time zones")
    return { from, to }
}

const forbidden: SimulationResponse = { status: 403, headers: { "content-type": "text/plain" }, body: "Forbidden" }

const list = (context: SimulationContext<AgodaState>, criteria: XmlElement, recent: boolean): SimulationResponse => {
    const ids = childrenOf(criteria, "property").map((property) => property.attributes.id ?? "")
    if (ids.length === 0 || ids.length > MAX_PROPERTIES) return invalid(context, "Send one to five properties")
    if (!ids.includes(context.settings.values.propertyId ?? "")) return forbidden
    const window = windowOf(context, criteria, recent)
    if ("status" in window) return window
    const wanted = criteria.attributes.status
    const found = context.state.bookings.filter((booking) => {
        const at = Date.parse(recent ? booking.lastAction : booking.createdAt)
        return at >= window.from && at <= window.to && (wanted === undefined || booking.status === wanted)
    })
    return result(context, [
        {
            name: "properties",
            attributes: { count: "1" },
            children: [
                {
                    name: "property",
                    attributes: { id: context.settings.values.propertyId },
                    children: [
                        {
                            name: "bookings",
                            children: found.map((booking: AgodaBooking) => ({
                                name: "booking",
                                attributes: { ...bookingLine(booking), acknowledge: String(booking.acknowledge) },
                            })),
                        },
                    ],
                },
            ],
        },
    ])
}

const detail = (context: SimulationContext<AgodaState>, criteria: XmlElement): SimulationResponse => {
    const properties = childrenOf(criteria, "property")
    const property = properties[0]
    if (properties.length !== 1 || !property) return invalid(context, "Send one property")
    if (property.attributes.id !== context.settings.values.propertyId) return forbidden
    const ids = childrenOf(property, "booking").map((booking) => booking.attributes.id ?? "")
    if (ids.length === 0 || ids.length > MAX_IDS) return invalid(context, "Send one to fifty booking ids")
    const found = context.state.bookings.filter((booking) => ids.includes(booking.id))
    return result(context, [
        {
            name: "bookings",
            attributes: { count: String(found.length), iataid: "96637800" },
            children: found.map((booking) => bookingDetail(context, booking)),
        },
    ])
}

/** The call a request names; a detail call may leave the number out. */
const callOf = (root: XmlElement, criteria: XmlElement): string => {
    if (root.attributes.type !== undefined) return root.attributes.type
    const named = childrenOf(criteria, "property").some((property) => childrenOf(property, "booking").length > 0)
    return named ? CALL.detail : ""
}

const retrieve = (request: SimulationRequest, context: SimulationContext<AgodaState>): SimulationResponse => {
    if (!hasLivingToken(request, context)) return forbidden
    const read = readXml(request.rawBody, { maxBytes: MAX_BYTES })
    if (!read.ok) return invalid(context, "The request is not valid XML")
    const criteria = childOf(read.root, "criteria")
    if (read.root.name !== "request" || !criteria) return invalid(context, "The request has no criteria")
    const call = callOf(read.root, criteria)
    if (call === CALL.detail) return detail(context, criteria)
    if (call === CALL.list) return list(context, criteria, false)
    if (call === CALL.recent) return list(context, criteria, true)
    return invalid(context, "This request type is not simulated")
}

/** GetBookingList (3), GetBookingDetail (4) and GetBookingListV2 (9) on the one XML endpoint. */
export const AGODA_RETRIEVAL_ROUTE: SimulationRoute<AgodaState> = {
    method: "POST",
    pattern: "/api",
    access: "token",
    handle: retrieve,
}
