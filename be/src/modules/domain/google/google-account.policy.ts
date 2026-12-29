import type { SimulationContext, SimulationProfile } from "@modules/platform/simulation-vendor"
import type { GoogleCalendar, GoogleState } from "./google.contracts"
import { GOOGLE_TIME_ZONE } from "./google.templates"

/** The empty primary calendar of a person; its id is their address. */
export const primaryCalendar = (profile: Pick<SimulationProfile, "id" | "email" | "name">): GoogleCalendar => ({
    id: profile.email,
    profileId: profile.id,
    summary: profile.email,
    timeZone: GOOGLE_TIME_ZONE,
    primary: true,
    events: [],
})

/** Gives a person their primary calendar the first time they use the simulator. */
export const accountOf = (context: SimulationContext<GoogleState>, profile: SimulationProfile): void => {
    if (context.state.calendars.some((calendar) => calendar.profileId === profile.id && calendar.primary)) return
    context.state.calendars.push(primaryCalendar(profile))
}

/** The calendar of this person the path names; `primary` is theirs, another person's is not found. */
export const calendarOf = (state: GoogleState, profileId: string, calendarId: string): GoogleCalendar | undefined =>
    state.calendars.find(
        (calendar) =>
            calendar.profileId === profileId &&
            (calendar.id === calendarId || (calendarId === "primary" && calendar.primary)),
    )
