import type { GoogleWhen } from "./google.schema"

// every sample calendar is in Asia/Ho_Chi_Minh, which has no summer time
const OFFSET_HOURS = 7
const OFFSET = "+07:00"
const HOUR_MS = 3_600_000
const DATE = /^\d{4}-\d{2}-\d{2}$/
const ZONED = /(Z|[+-]\d{2}:\d{2})$/i
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i

/** The instant of a stored start or end; a plain date is its midnight in the calendar's zone. */
export const instantOf = (value: string): number => Date.parse(DATE.test(value) ? `${value}T00:00:00${OFFSET}` : value)

/** Whether the day a time starts with exists: `Date.parse` alone reads 30 February as 2 March. */
const realDay = (value: string): boolean => {
    const day = value.slice(0, 10)
    const midnight = new Date(`${day}T00:00:00Z`)
    return !Number.isNaN(midnight.getTime()) && midnight.toISOString().startsWith(day)
}

/** The instant a query names, or null when it is not an RFC 3339 time with an offset or names no real day. */
export const queryInstant = (value: string): number | null =>
    RFC3339.test(value) && realDay(value) && !Number.isNaN(Date.parse(value)) ? Date.parse(value) : null

/** A start or end as the state keeps it, or null when it names no time. */
export const storedTime = (when: GoogleWhen | undefined): string | null => {
    if (when?.date) return realDay(when.date) ? when.date : null
    if (!when?.dateTime || !realDay(when.dateTime)) return null
    // guess: a time without offset is read in the calendar's zone whatever `timeZone` says
    const instant = Date.parse(ZONED.test(when.dateTime) ? when.dateTime : `${when.dateTime}${OFFSET}`)
    return Number.isNaN(instant) ? null : new Date(instant).toISOString()
}

/** A stored start or end as the API shows it. */
export const shownTime = (value: string, timeZone: string): Record<string, string> => {
    if (DATE.test(value)) return { date: value }
    const local = new Date(Date.parse(value) + OFFSET_HOURS * HOUR_MS).toISOString().slice(0, 19)
    return { dateTime: `${local}${OFFSET}`, timeZone }
}
