import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { GoogleCalendar, GoogleState } from "./google.contracts"
import { calendarOf } from "./google-account.policy"
import { googleError, googleOk } from "./google-answer.policy"
import { jsonBody } from "./google-body.policy"
import { googleRoute } from "./google-route.policy"
import { instantOf } from "./google-time.policy"
import { googleBusySchema } from "./google.schema"
import { GOOGLE_SCOPES } from "./google.templates"

/** The busy stretches of a calendar inside the window, overlaps joined. */
const busyOf = (calendar: GoogleCalendar, from: number, to: number) => {
    const spans = calendar.events
        .filter((event) => event.status !== "cancelled")
        .map((event) => [Math.max(instantOf(event.start), from), Math.min(instantOf(event.end), to)] as const)
        .filter(([start, end]) => end > start)
        .toSorted((one, two) => one[0] - two[0])
    const joined: Array<[number, number]> = []
    for (const [start, end] of spans) {
        const last = joined.at(-1)
        if (last && start <= last[1]) last[1] = Math.max(last[1], end)
        else joined.push([start, end])
    }
    return joined.map(([start, end]) => ({ start: new Date(start).toISOString(), end: new Date(end).toISOString() }))
}

/** `freeBusy.query`; a calendar the caller cannot see answers `notFound` inside the result. */
export const GOOGLE_FREEBUSY_ROUTE: SimulationRoute<GoogleState> = googleRoute(
    "POST",
    "/calendar/v3/freeBusy",
    GOOGLE_SCOPES.freeBusy,
    (request, context, caller) => {
        const body = jsonBody(request, googleBusySchema)
        if (!body) return googleError(400, "badRequest", "Bad Request")
        const from = Date.parse(body.timeMin)
        const to = Date.parse(body.timeMax)
        if (to <= from) return googleError(400, "timeRangeEmpty", "The specified time range is empty.")
        const calendars = body.items.map(({ id }) => {
            const calendar = calendarOf(context.state, caller.profile.id, id)
            return [
                id,
                calendar
                    ? { busy: busyOf(calendar, from, to) }
                    : { errors: [{ domain: "global", reason: "notFound" }], busy: [] },
            ] as const
        })
        return googleOk({
            kind: "calendar#freeBusy",
            timeMin: new Date(from).toISOString(),
            timeMax: new Date(to).toISOString(),
            calendars: Object.fromEntries(calendars),
        })
    },
)
