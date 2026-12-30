import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { ExpediaIdFilter, ExpediaItineraryFilter, ExpediaNode } from "./expedia-api.contracts"
import type { ExpediaReservation, ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { expediaRefused } from "./expedia-input.policy"
import { reservationView } from "./expedia-view.policy"

/** Records per page when reservations are asked by id, and the most a page holds at all. */
const ID_PAGE = 25
const PAGE = 100
const DAY_MS = 86_400_000
/** How far back and ahead reservations are kept, as published. */
const PAST_DAYS = 465
const FUTURE_DAYS = 500

/** A day or a moment between two bounds. */
export interface ExpediaRange {
    /** The first. */
    readonly from: string
    /** The last; open when absent. */
    readonly to?: string | null
}

/** The `ReservationFilterInput` of the schema. */
export interface ExpediaReservationFilter {
    /** By arrival day. */
    readonly checkInDate?: ExpediaRange | null
    /** By departure day. */
    readonly checkOutDate?: ExpediaRange | null
    /** By the moment of the latest change. */
    readonly lastUpdatedDateTime?: ExpediaRange | null
    /** By reservation id. */
    readonly reservationIds?: ReadonlyArray<ExpediaIdFilter> | null
    /** By itinerary reference. */
    readonly alternativeIds?: ReadonlyArray<ExpediaItineraryFilter> | null
    /** By status. */
    readonly status?: ReadonlyArray<string | null> | null
    /** By whether the partner confirmed. */
    readonly supplierConfirmationStatus?: "CONFIRMED" | "NOT_CONFIRMED" | null
}

/** The arguments of `reservations`. */
export interface ExpediaPageArgs {
    /** What to keep. */
    readonly filter?: ExpediaReservationFilter | null
    /** Records per page. */
    readonly pageSize: number
    /** The cursor of the record before the page. */
    readonly after?: string | null
}

/** A page cursor: the position of a record, one first, in Base64. */
export const cursorOf = (position: number): string => Buffer.from(String(position)).toString("base64")

/** The position a cursor names; an unreadable one is refused. */
export const positionOf = (cursor: string | null | undefined): number => {
    if (cursor === null || cursor === undefined) return 0
    const read = Buffer.from(cursor, "base64").toString("utf8")
    const position = Number(read)
    if (read === "" || !Number.isInteger(position) || position < 0)
        throw expediaRefused("The cursor is not one of this query.")
    return position
}

const inRange = (value: string, range: ExpediaRange | null | undefined): boolean =>
    !range || (value >= range.from && (!range.to || value <= range.to))

const matches = (reservation: ExpediaReservation, filter: ExpediaReservationFilter): boolean => {
    const { reservationIds, alternativeIds, status, supplierConfirmationStatus, lastUpdatedDateTime } = filter
    const supplier = reservation.confirmationCode ?? reservation.id
    const isConfirmed = reservation.confirmationCode !== null
    if (!inRange(reservation.checkInDate, filter.checkInDate)) return false
    if (!inRange(reservation.checkOutDate, filter.checkOutDate)) return false
    if (lastUpdatedDateTime) {
        const at = Date.parse(reservation.updatedAt)
        if (at < Date.parse(lastUpdatedDateTime.from)) return false
        if (lastUpdatedDateTime.to && at > Date.parse(lastUpdatedDateTime.to)) return false
    }
    if (reservationIds && !reservationIds.some((asked) => asked.id === reservation.id || asked.id === supplier))
        return false
    if (alternativeIds && !alternativeIds.some((asked) => asked.itineraryReference === `76${reservation.id}`))
        return false
    if (status && !status.includes(reservation.status)) return false
    return !supplierConfirmationStatus || isConfirmed === (supplierConfirmationStatus === "CONFIRMED")
}

const isKept = (reservation: ExpediaReservation, now: number): boolean =>
    Date.parse(reservation.checkOutDate) >= now - PAST_DAYS * DAY_MS &&
    Date.parse(reservation.createdAt) <= now + FUTURE_DAYS * DAY_MS

/** One page of the property's reservations, the earliest made first. */
export const reservationsPage = (context: SimulationContext<ExpediaState>, args: ExpediaPageArgs): ExpediaNode => {
    const { pageSize, after } = args
    const filter = args.filter ?? {}
    if (pageSize < 1) throw expediaRefused("pageSize must be at least 1.")
    const size = Math.min(pageSize, filter.reservationIds ? ID_PAGE : PAGE)
    const now = context.now().getTime()
    const found = context.state.reservations
        .filter((reservation) => isKept(reservation, now) && matches(reservation, filter))
        .toSorted((left, right) => left.createdAt.localeCompare(right.createdAt))
    const start = positionOf(after)
    const edges = found.slice(start, start + size).map((reservation, index) => ({
        cursor: cursorOf(start + index + 1),
        node: reservationView(context, reservation),
    }))
    return {
        totalCount: found.length,
        pageInfo: { hasNextPage: start + edges.length < found.length, endCursor: edges.at(-1)?.cursor ?? null },
        edges,
    }
}

/** The single `reservation` query. */
export const reservationQuery = (context: SimulationContext<ExpediaState>, id: string): ExpediaNode => {
    const found = context.state.reservations.find((candidate) => candidate.id === id)
    if (!found) throw expediaRefused(`id: ${id} not found.`, ExpediaErrorCode.Missing)
    return reservationView(context, found)
}
