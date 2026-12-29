import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { childOf, childrenOf, pathOf, readXml, xmlText, type XmlElement, type XmlNode } from "@modules/platform/xml"
import {
    travelokaNotFound,
    travelokaOk,
    travelokaRefusal,
    travelokaUnauthorized,
    type TravelokaFault,
} from "./traveloka-answer.policy"
import { basicOf, travelokaSame } from "./traveloka-auth.policy"
import { leaf, node } from "./traveloka-node.policy"
import type { TravelokaAriRow, TravelokaRoom, TravelokaState } from "./traveloka.contracts"

const BASE = "/accom/v1/xml/opentravel/:provider"
const DAY_MS = 86_400_000
const DAYS_MAX = 720

type Work = (
    root: XmlElement,
    context: SimulationContext<TravelokaState>,
    request: SimulationRequest,
) => SimulationResponse

const fault = (type: string, code: string, text: string): TravelokaFault => ({ type, code, text })

const MISSING = fault("13", "321", "Required field missing")

const isPartner = (request: SimulationRequest, context: SimulationContext<TravelokaState>): boolean => {
    const { username = "", password = "", providerId = "" } = context.settings.values
    const given = basicOf(request.headers.authorization ?? "")
    return (
        travelokaSame(given.username, username) &&
        travelokaSame(given.password, password) &&
        request.params.provider === providerId
    )
}

/** A `POST` of one service of the partner API: Basic on every call, then the document it names. */
const service = (pattern: string, verb: string, root: string, work: Work): SimulationRoute<TravelokaState> => ({
    method: "POST",
    pattern: `${BASE}${pattern}`,
    access: "token",
    handle: (request, context) => {
        if (!isPartner(request, context)) return travelokaUnauthorized(request)
        if (request.params.verb !== verb) return travelokaNotFound(request)
        const read = readXml(request.rawBody)
        if (!read.ok || read.root.name !== root)
            return travelokaRefusal(request, fault("13", "320", `An ${root} document is expected`))
        return work(read.root, context, request)
    },
})

const ping: Work = (root, _context, request) => travelokaOk(request, [leaf("EchoData", xmlText(root, "EchoData"))])

const roomNodes = (room: TravelokaRoom): XmlNode =>
    node("RoomStay", {}, [
        node("RoomTypes", {}, [
            node("RoomType", { RoomTypeCode: room.roomTypeCode }, [node("RoomDescription", { Name: room.name })]),
        ]),
        node(
            "RatePlans",
            {},
            room.ratePlans.map((plan) =>
                node("RatePlan", { RatePlanCode: plan.code }, [node("RatePlanDescription", { Name: plan.name })]),
            ),
        ),
        node("GuestCounts", {}, [
            node("GuestCount", { AgeQualifyingCode: "10", Count: String(room.adults) }),
            node("GuestCount", { AgeQualifyingCode: "8", Count: String(room.children) }),
        ]),
    ])

const mapping: Work = (root, context, request) => {
    const criterion = pathOf(root, "AvailRequestSegments", "AvailRequestSegment", "HotelSearchCriteria", "Criterion")
    const hotelCode = (criterion && childOf(criterion, "HotelRef"))?.attributes.HotelCode
    if (hotelCode === undefined) return travelokaRefusal(request, MISSING)
    if (hotelCode !== context.state.hotel.hotelCode)
        return travelokaRefusal(request, fault("13", "392", "Unknown hotel code"))
    return travelokaOk(request, [
        node(
            "RoomStays",
            {},
            context.state.rooms.map((room) => roomNodes(room)),
        ),
    ])
}

/** The calendar day of a text, or null when it is none. */
const dayOf = (text: string): number | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
    const at = Date.parse(`${text}T00:00:00Z`)
    return Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== text ? null : at
}

/** One status message as rows to store, or why it is refused. */
const rowsOf = (message: XmlElement, state: TravelokaState): ReadonlyArray<TravelokaAriRow> | TravelokaFault => {
    const control = childOf(message, "StatusApplicationControl")
    if (!control) return MISSING
    const { Start = "", End = "", InvTypeCode = "", RatePlanCode = "" } = control.attributes
    const room = state.rooms.find((each) => each.roomTypeCode === InvTypeCode)
    if (!room) return fault("13", "402", "Unknown room type")
    if (RatePlanCode !== "" && !room.ratePlans.some((plan) => plan.code === RatePlanCode))
        return fault("13", "249", "Unknown rate plan code")
    const start = dayOf(Start)
    const end = dayOf(End)
    if (start === null || end === null) return fault("13", "15", "Invalid date")
    if (end < start) return fault("13", "135", "The end date is before the start date")
    if ((end - start) / DAY_MS >= DAYS_MAX) return fault("13", "404", "The date range is too long")
    const limit = message.attributes.BookingLimit
    if (limit !== undefined && !/^\d{1,4}$/.test(limit)) return fault("13", "320", "Invalid BookingLimit")
    const restriction = childOf(message, "RestrictionStatus")?.attributes
    const kind = restriction?.Restriction
    const status = restriction?.Status
    if (
        restriction &&
        (!["Master", "Arrival", "Departure"].includes(kind ?? "") || !["Open", "Close"].includes(status ?? ""))
    )
        return fault(
            "13",
            "320",
            "Invalid restriction: Restriction is Master, Arrival or Departure, Status is Open or Close",
        )
    const count = (end - start) / DAY_MS + 1
    return Array.from({ length: count }, (_, index) => {
        const date = new Date(start + index * DAY_MS).toISOString().slice(0, 10)
        const old = state.ari.find(
            (row) => row.roomTypeCode === InvTypeCode && row.ratePlanCode === RatePlanCode && row.date === date,
        )
        const closes = status === "Close"
        return {
            roomTypeCode: InvTypeCode,
            ratePlanCode: RatePlanCode,
            date,
            bookingLimit: limit === undefined ? (old?.bookingLimit ?? null) : Number(limit),
            closed: kind === "Master" ? closes : (old?.closed ?? false),
            closedToArrival: kind === "Arrival" ? closes : (old?.closedToArrival ?? false),
            closedToDeparture: kind === "Departure" ? closes : (old?.closedToDeparture ?? false),
        }
    })
}

const isSame = (left: TravelokaAriRow, right: TravelokaAriRow): boolean =>
    left.roomTypeCode === right.roomTypeCode && left.ratePlanCode === right.ratePlanCode && left.date === right.date

const availability: Work = (root, context, request) => {
    const messages = childOf(root, "AvailStatusMessages")
    if (!messages) return travelokaRefusal(request, MISSING)
    if (messages.attributes.HotelCode !== context.state.hotel.hotelCode)
        return travelokaRefusal(request, fault("13", "392", "Unknown hotel code"))
    const list = childrenOf(messages, "AvailStatusMessage")
    if (list.length === 0) return travelokaRefusal(request, MISSING)
    const rows: Array<TravelokaAriRow> = []
    // all or nothing: one wrong message stores none
    for (const message of list) {
        const read = rowsOf(message, context.state)
        if ("code" in read) return travelokaRefusal(request, read)
        rows.push(...read)
    }
    for (const row of rows) context.state.ari = [...context.state.ari.filter((old) => !isSame(old, row)), row]
    return travelokaOk(request)
}

/** Ping, get mapping and push availability. */
export const TRAVELOKA_ARI_ROUTES: ReadonlyArray<SimulationRoute<TravelokaState>> = [
    service("/ari/:verb", ":ping", "OTA_PingRQ", ping),
    service("/ari/accom-rooms/:verb", ":get", "OTA_HotelAvailRQ", mapping),
    service("/ari/accom-availability-restrictions/:verb", ":push", "OTA_HotelAvailNotifRQ", availability),
]
