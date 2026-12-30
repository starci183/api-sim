import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleEvent, GoogleState } from "./google.contracts"
import type { GoogleEventBody } from "./google.schema"
import { instantOf, storedTime } from "./google-time.policy"

const ID_HEX = 26

/** What an event is made from. */
export interface GoogleEventDraft {
    /** The id the app chose. */
    readonly id?: string | undefined
    /** The starting fields, which the body then replaces. */
    readonly base: GoogleEvent | null
    /** The body of the call. */
    readonly body: GoogleEventBody
}

/** A new, empty event with this id. */
export const blankEvent = (context: SimulationContext<GoogleState>, id?: string): GoogleEvent => {
    const now = context.now().toISOString()
    return {
        id: id ?? context.randomHex(ID_HEX),
        summary: "",
        description: "",
        location: "",
        start: "",
        end: "",
        attendees: [],
        status: "confirmed",
        created: now,
        updated: now,
        lastActor: "app",
    }
}

const textOf = (next: string | null | undefined, old: string): string => (next === undefined ? old : (next ?? ""))

/** The fields after `body`: a given one replaces, null clears, a missing one stays. */
export const merged = (event: GoogleEvent, body: GoogleEventBody): GoogleEvent => ({
    ...event,
    summary: textOf(body.summary, event.summary),
    description: textOf(body.description, event.description),
    location: textOf(body.location, event.location),
    start: body.start === undefined ? event.start : (storedTime(body.start) ?? ""),
    end: body.end === undefined ? event.end : (storedTime(body.end) ?? ""),
    attendees: body.attendees === undefined ? event.attendees : (body.attendees ?? []).map((guest) => guest.email),
    status: body.status ?? event.status,
})

/** Why an event cannot be kept, as a reason and a sentence, or null. */
export const timeFault = (event: GoogleEvent): readonly [string, string] | null => {
    if (event.start === "") return ["required", "Missing start time."]
    if (event.end === "") return ["required", "Missing end time."]
    // a whole day is kept as a date, an instant has a `T`; an event has one form at both ends
    if (event.start.includes("T") !== event.end.includes("T")) return ["invalid", "Invalid start time."]
    if (instantOf(event.end) < instantOf(event.start)) return ["timeRangeEmpty", "The specified time range is empty."]
    return null
}
