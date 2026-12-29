/** The clock of the simulator's people: Vietnam, which has one offset all year. */
const OFFSET = "+07:00"
const OFFSET_MS = 7 * 3_600_000

const SHAPE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/

const two = (value: number | string): string => String(value).padStart(2, "0")

/** True for a day of the calendar: 31/02 rolls over to another day. */
const isDay = (day: string): boolean => {
    const at = new Date(`${day}T00:00:00Z`)
    return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day)
}

/** A typed `30/12/2026 15:00` as an instant, `30/12/2026` as a whole day, or nothing for anything else. */
export const momentOf = (typed: string): string | undefined => {
    const [, day = "", month = "", year = "", hour, minute] = SHAPE.exec(typed.trim()) ?? []
    const date = `${year}-${two(month)}-${two(day)}`
    if (year === "" || !isDay(date)) return undefined
    if (hour === undefined || minute === undefined) return date
    if (Number(hour) > 23 || Number(minute) > 59) return undefined
    return new Date(`${date}T${two(hour)}:${minute}:00${OFFSET}`).toISOString()
}

/** An instant or a whole day as a person types it; an empty string for a text that is neither. */
export const typedMoment = (moment: string): string => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(moment)) return moment.split("-").toReversed().join("/")
    const at = Date.parse(moment)
    if (Number.isNaN(at)) return ""
    const local = new Date(at + OFFSET_MS)
    const day = [two(local.getUTCDate()), two(local.getUTCMonth() + 1), local.getUTCFullYear()].join("/")
    return `${day} ${two(local.getUTCHours())}:${two(local.getUTCMinutes())}`
}
