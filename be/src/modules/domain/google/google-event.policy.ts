import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleActor, GoogleCalendar, GoogleEvent, GoogleState } from "./google.contracts"
import { notify } from "./google-notice.policy"
import { shownTime } from "./google-time.policy"

/** Marks an event changed and tells the watchers. `updated` rises within a calendar, so a sync token never misses one. */
export const touchEvent = (
    context: SimulationContext<GoogleState>,
    calendar: GoogleCalendar,
    event: GoogleEvent,
    actor: GoogleActor,
): Array<string> => {
    const latest = Math.max(0, ...calendar.events.map((other) => Date.parse(other.updated)))
    event.updated = new Date(Math.max(context.now().getTime(), latest + 1)).toISOString()
    event.lastActor = actor
    return notify(context, `calendar:${calendar.id}`)
}

const htmlLink = (calendar: GoogleCalendar, event: GoogleEvent): string => {
    const eid = Buffer.from([event.id, calendar.id].join(" ")).toString("base64url")
    return `https://www.google.com/calendar/event?eid=${eid}`
}

/** An event as the Calendar API shows it. */
export const eventResource = (calendar: GoogleCalendar, event: GoogleEvent): Record<string, unknown> => ({
    kind: "calendar#event",
    etag: `"${Date.parse(event.updated) * 1000}"`,
    id: event.id,
    status: event.status,
    htmlLink: htmlLink(calendar, event),
    created: event.created,
    updated: event.updated,
    ...(event.summary ? { summary: event.summary } : {}),
    ...(event.description ? { description: event.description } : {}),
    ...(event.location ? { location: event.location } : {}),
    creator: { email: calendar.id, self: true },
    organizer: { email: calendar.id, self: true },
    start: shownTime(event.start, calendar.timeZone),
    end: shownTime(event.end, calendar.timeZone),
    iCalUID: `${event.id}@google.com`,
    ...(event.attendees.length > 0
        ? { attendees: event.attendees.map((email) => ({ email, responseStatus: "needsAction" })) }
        : {}),
    reminders: { useDefault: true },
})
