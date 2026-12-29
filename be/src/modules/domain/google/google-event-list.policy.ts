import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { GoogleCalendar, GoogleEvent } from "./google.contracts"
import { googleError, googleOk } from "./google-answer.policy"
import { eventResource } from "./google-event.policy"
import { instantOf, queryInstant } from "./google-time.policy"

const PAGE_DEFAULT = 250
const PAGE_MAX = 2500
// guess: how long a sync token lives is not published
const SYNC_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000
const SYNC = /^sync_(\d+)_(\d+)$/
const NOT_WITH_SYNC = ["timeMin", "timeMax", "orderBy", "q", "updatedMin"]

/** The events a list asks for, or why it cannot be answered. */
type Selection = ReadonlyArray<GoogleEvent> | SimulationResponse

const changedSince = (calendar: GoogleCalendar, query: URLSearchParams, token: string, now: number): Selection => {
    if (NOT_WITH_SYNC.some((name) => query.has(name)))
        return googleError(400, "invalid", "Sync token cannot be used with this parameter.")
    const found = SYNC.exec(token)
    if (!found || now - Number(found[2]) > SYNC_LIFETIME_MS)
        return googleError(410, "fullSyncRequired", "Sync token is no longer valid, a full sync is required.")
    return calendar.events.filter((event) => Date.parse(event.updated) > Number(found[1]))
}

const inWindow = (calendar: GoogleCalendar, query: URLSearchParams): Selection => {
    const min = query.get("timeMin")
    const max = query.get("timeMax")
    const from = min === null ? -Infinity : queryInstant(min)
    const to = max === null ? Infinity : queryInstant(max)
    if (from === null || to === null) return googleError(400, "badRequest", "Bad Request")
    if (to <= from) return googleError(400, "timeRangeEmpty", "The specified time range is empty.")
    const order = query.get("orderBy")
    if (order !== null && order !== "startTime" && order !== "updated")
        return googleError(400, "invalid", "Invalid Value")
    if (order === "startTime" && query.get("singleEvents") !== "true")
        return googleError(400, "badRequest", "The requested ordering is not available for the particular query.")
    const text = (query.get("q") ?? "").toLowerCase()
    const found = calendar.events.filter(
        (event) =>
            (query.get("showDeleted") === "true" || event.status !== "cancelled") &&
            instantOf(event.end) > from &&
            instantOf(event.start) < to &&
            `${event.summary} ${event.description} ${event.location}`.toLowerCase().includes(text),
    )
    if (order === null) return found
    return found.toSorted((one, two) =>
        order === "updated"
            ? Date.parse(one.updated) - Date.parse(two.updated)
            : instantOf(one.start) - instantOf(two.start),
    )
}

/** `events.list`: by time window or by sync token, a page at a time. */
export const listEvents = (request: SimulationRequest, calendar: GoogleCalendar, now: number): SimulationResponse => {
    const { query } = request
    const token = query.get("syncToken")
    const selection = token === null ? inWindow(calendar, query) : changedSince(calendar, query, token, now)
    if ("status" in selection) return selection
    const size = Math.min(Number(query.get("maxResults") ?? PAGE_DEFAULT), PAGE_MAX)
    const offset = Number(query.get("pageToken") ?? 0)
    if (!Number.isInteger(size) || size < 1 || !Number.isInteger(offset) || offset < 0)
        return googleError(400, "invalid", "Invalid Value")
    const next = offset + size
    const watermark = Math.max(0, ...calendar.events.map((event) => Date.parse(event.updated)))
    return googleOk({
        kind: "calendar#events",
        summary: calendar.summary,
        timeZone: calendar.timeZone,
        updated: new Date(watermark || now).toISOString(),
        accessRole: "owner",
        items: selection.slice(offset, next).map((event) => eventResource(calendar, event)),
        ...(next < selection.length ? { nextPageToken: String(next) } : { nextSyncToken: `sync_${watermark}_${now}` }),
    })
}
