import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleCalendar, GoogleEvent, GoogleState } from "./google.contracts"
import { calendarOf } from "./google-account.policy"
import { googleEmpty, googleError, googleNotFound, googleOk } from "./google-answer.policy"
import { jsonBody } from "./google-body.policy"
import { listEvents } from "./google-event-list.policy"
import { eventResource, touchEvent } from "./google-event.policy"
import { blankEvent, merged, timeFault } from "./google-event-write.policy"
import { googleRoute, type GoogleCaller } from "./google-route.policy"
import { googleEventSchema } from "./google.schema"
import { GOOGLE_SCOPES } from "./google.templates"
import { stopChannel, watch } from "./google-watch.policy"

/** The work of a call on one calendar of the caller. */
type CalendarWork = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    calendar: GoogleCalendar,
) => SimulationResponse

const BASE = "/calendar/v3/calendars/:calendarId/events"

const on = (
    method: SimulationRoute<GoogleState>["method"],
    pattern: string,
    scopes: ReadonlyArray<string>,
    work: CalendarWork,
): SimulationRoute<GoogleState> =>
    googleRoute(method, pattern, scopes, (request, context, caller) => {
        const calendar = calendarOf(context.state, caller.profile.id, request.params.calendarId ?? "")
        return calendar ? work(request, context, calendar) : googleNotFound()
    })

const found = (request: SimulationRequest, calendar: GoogleCalendar): GoogleEvent | undefined =>
    calendar.events.find((event) => event.id === request.params.eventId)

const insert: CalendarWork = (request, context, calendar) => {
    const body = jsonBody(request, googleEventSchema)
    if (!body) return googleError(400, "invalid", "Invalid resource.")
    if (body.id !== undefined && calendar.events.some((event) => event.id === body.id))
        return googleError(409, "duplicate", "The requested identifier already exists.")
    const event = merged(blankEvent(context, body.id), body)
    const fault = timeFault(event)
    if (fault) return googleError(400, ...fault)
    calendar.events.push(event)
    touchEvent(context, calendar, event, "app")
    return googleOk(eventResource(calendar, event))
}

/** `patch` keeps the fields the body leaves out; `update` starts from an empty event. */
const change =
    (whole: boolean): CalendarWork =>
    (request, context, calendar) => {
        const current = found(request, calendar)
        if (!current) return googleNotFound()
        const body = jsonBody(request, googleEventSchema)
        if (!body) return googleError(400, "invalid", "Invalid resource.")
        const base = whole ? { ...blankEvent(context, current.id), created: current.created } : current
        const next = merged(base, body)
        const fault = timeFault(next)
        if (fault) return googleError(400, ...fault)
        calendar.events[calendar.events.indexOf(current)] = next
        touchEvent(context, calendar, next, "app")
        return googleOk(eventResource(calendar, next))
    }

const remove: CalendarWork = (request, context, calendar) => {
    const event = found(request, calendar)
    if (!event) return googleNotFound()
    if (event.status === "cancelled") return googleError(410, "deleted", "Resource has been deleted")
    event.status = "cancelled"
    touchEvent(context, calendar, event, "app")
    return googleEmpty()
}

const calendarList = (context: SimulationContext<GoogleState>, caller: GoogleCaller): SimulationResponse =>
    googleOk({
        kind: "calendar#calendarList",
        items: context.state.calendars
            .filter((calendar) => calendar.profileId === caller.profile.id)
            .map((calendar) => ({
                kind: "calendar#calendarListEntry",
                id: calendar.id,
                summary: calendar.summary,
                timeZone: calendar.timeZone,
                accessRole: "owner",
                selected: true,
                ...(calendar.primary ? { primary: true } : {}),
            })),
    })

/** The Calendar API of `www.googleapis.com`. */
export const GOOGLE_CALENDAR_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    googleRoute("GET", "/calendar/v3/users/me/calendarList", GOOGLE_SCOPES.calendarListRead, (_, context, caller) =>
        calendarList(context, caller),
    ),
    on("GET", BASE, GOOGLE_SCOPES.eventsRead, (request, context, calendar) =>
        listEvents(request, calendar, context.now().getTime()),
    ),
    on("POST", `${BASE}/watch`, GOOGLE_SCOPES.eventsRead, (request, context, calendar) =>
        watch(request, context, `calendar:${calendar.id}`),
    ),
    on("GET", `${BASE}/:eventId`, GOOGLE_SCOPES.eventsRead, (request, _, calendar) => {
        const event = found(request, calendar)
        return event ? googleOk(eventResource(calendar, event)) : googleNotFound()
    }),
    on("POST", BASE, GOOGLE_SCOPES.eventsWrite, insert),
    on("PATCH", `${BASE}/:eventId`, GOOGLE_SCOPES.eventsWrite, change(false)),
    on("PUT", `${BASE}/:eventId`, GOOGLE_SCOPES.eventsWrite, change(true)),
    on("DELETE", `${BASE}/:eventId`, GOOGLE_SCOPES.eventsWrite, remove),
    googleRoute("POST", "/calendar/v3/channels/stop", GOOGLE_SCOPES.channelStop, stopChannel),
]
