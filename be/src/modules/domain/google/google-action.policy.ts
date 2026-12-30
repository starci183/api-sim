import { GoogleErrorCode } from "./errors/google.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import { GOOGLE_MESSAGES } from "./messages/google.messages"
import type { GoogleState } from "./google.contracts"
import { writeCell } from "./google-a1.policy"
import { eventResource, touchEvent } from "./google-event.policy"
import { blankEvent, timeFault } from "./google-event-write.policy"
import { addFile, fileResource, removeFile, touchFile } from "./google-file.policy"
import { accountOf } from "./google-account.policy"
import {
    googleCellSchema,
    googleEventActionSchema,
    googleEventDeleteSchema,
    googleFileActionSchema,
    googleFileDeleteSchema,
    googleSignInSchema,
} from "./google.schema"
import { googleHeld, googleInput, googleRefused } from "./google-input.policy"
import { GOOGLE_REVIEW_ACTIONS } from "./google-review-action.policy"

// guess: Google does not publish how long a code lives; the contract says ten minutes
const CODE_LIFETIME_MS = 10 * 60 * 1000
const CODE_HEX = 40

const signIn = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"requestId": text, "allow": true or false, "profileId"?: text, "scopes"?: texts}'
    const { requestId, allow, profileId, scopes } = googleInput(input, googleSignInSchema, shape)
    const pending = context.state.signInRequests.find((candidate) => candidate.id === requestId)
    if (!pending) throw googleRefused("This sign-in page is no longer open.", GoogleErrorCode.PageClosed)
    const target = new URL(pending.redirectUri)
    if (pending.state !== null) target.searchParams.set("state", pending.state)
    if (allow) {
        const profile = context.profiles.find((candidate) => candidate.id === profileId)
        if (!profile) throw googleRefused("Choose a profile.", GoogleErrorCode.ProfileNotChosen)
        const granted = scopes ?? pending.scopes
        if (granted.length === 0 || !granted.every((scope) => pending.scopes.includes(scope)))
            throw googleRefused(
                "Allow at least one of the scopes the app asked for, and no other.",
                GoogleErrorCode.ScopesRefused,
            )
        accountOf(context, profile)
        const [, ...nonce] = pending.id.split(".")
        const code = [`4/0sim_${context.randomHex(CODE_HEX)}`, ...nonce].join(".")
        context.state.codes.push({
            code,
            clientId: pending.clientId,
            redirectUri: pending.redirectUri,
            profileId: profile.id,
            scopes: granted,
            offline: pending.offline,
            codeChallenge: pending.codeChallenge,
            expiresAt: new Date(context.now().getTime() + CODE_LIFETIME_MS).toISOString(),
        })
        target.searchParams.set("code", code)
        target.searchParams.set("scope", granted.join(" "))
    } else target.searchParams.set("error", "access_denied")
    context.state.signInRequests = context.state.signInRequests.filter((candidate) => candidate !== pending)
    return { deliveryIds: [], result: { redirectTo: target.toString() } }
}

const calendarNamed = ({ state }: SimulationContext<GoogleState>, id: string) =>
    googleHeld(state.calendars, id, "There is no calendar with this id.", GoogleErrorCode.CalendarMissing)

const events = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"calendarId": text, "eventId"?: text, "summary"?: text, "start"?: time, "end"?: time}'
    const { calendarId, eventId, summary, start, end } = googleInput(input, googleEventActionSchema, shape)
    const calendar = calendarNamed(context, calendarId)
    const current = calendar.events.find((candidate) => candidate.id === eventId && candidate.status !== "cancelled")
    if (eventId !== undefined && !current)
        throw googleRefused("There is no event with this id.", GoogleErrorCode.EventMissing)
    const base = current ?? blankEvent(context)
    const next = {
        ...base,
        summary: summary ?? base.summary,
        start: start === undefined ? base.start : normal(start),
        end: end === undefined ? base.end : normal(end),
    }
    const fault = timeFault(next)
    if (fault) throw googleRefused(fault[1], GoogleErrorCode.TimeRefused)
    if (current) calendar.events[calendar.events.indexOf(current)] = next
    else calendar.events.push(next)
    const deliveryIds = touchEvent(context, calendar, next, "person")
    return { deliveryIds, result: eventResource(calendar, next) }
}

/** A date stays as it is; an instant is kept in UTC, as the API keeps it. */
const normal = (value: string): string => (value.includes("T") ? new Date(value).toISOString() : value)

const eventsDelete = (input: unknown, context: SimulationContext<GoogleState>) => {
    const { calendarId, eventId } = googleInput(input, googleEventDeleteSchema, '{"calendarId": text, "eventId": text}')
    const calendar = calendarNamed(context, calendarId)
    const event = calendar.events.find((candidate) => candidate.id === eventId && candidate.status !== "cancelled")
    if (!event) throw googleRefused("There is no event with this id.", GoogleErrorCode.EventMissing)
    event.status = "cancelled"
    return { deliveryIds: touchEvent(context, calendar, event, "person"), result: { eventId } }
}

const cells = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"spreadsheetId": text, "tab": text, "row": number, "column": number, "value": text}'
    const { spreadsheetId, tab, row, column, value } = googleInput(input, googleCellSchema, shape)
    const file = context.state.files.find((candidate) => candidate.id === spreadsheetId)
    const sheet = context.state.spreadsheets.find((candidate) => candidate.id === spreadsheetId)
    const page = sheet?.tabs.find((candidate) => candidate.title === tab)
    if (!file || !page) throw googleRefused("There is no such spreadsheet or tab.", GoogleErrorCode.SheetMissing)
    writeCell(page, row, column, value)
    return { deliveryIds: touchFile(context, file, "person"), result: { row, column, value } }
}

const files = (input: unknown, context: SimulationContext<GoogleState>) => {
    const shape = '{"profileId": text, "name": text, "text": text}'
    const { profileId, name, text } = googleInput(input, googleFileActionSchema, shape)
    if (!context.profiles.some((profile) => profile.id === profileId))
        throw googleRefused("There is no such profile.", GoogleErrorCode.ProfileMissing)
    const draft = { profileId, name, mimeType: "text/plain", parentId: null, content: Buffer.from(text) }
    const { file, deliveryIds } = addFile(context, draft, "person")
    return { deliveryIds, result: fileResource(file) }
}

const filesDelete = (input: unknown, context: SimulationContext<GoogleState>) => {
    const { fileId } = googleInput(input, googleFileDeleteSchema, '{"fileId": text}')
    const file = context.state.files.find((candidate) => candidate.id === fileId)
    if (!file) throw googleRefused("There is no file with this id.", GoogleErrorCode.FileMissing)
    return { deliveryIds: removeFile(context, file), result: { fileId } }
}

/** What the person at the screen does at Google. */
export const GOOGLE_ACTIONS: ReadonlyArray<SimulationAction<GoogleState>> = [
    {
        name: "sign-in",
        summary: "A person answers the Google consent page the app opened.",
        input: googleSignInSchema,
        example: { requestId: "the id of a pending consent page", allow: true, profileId: "p-an" },
        run: signIn,
    },
    {
        name: "events",
        summary: "A person adds or changes an event in a Google Calendar.",
        input: googleEventActionSchema,
        example: {
            calendarId: "an@example.test",
            summary: GOOGLE_MESSAGES.vi["example.summary"] ?? "",
            start: "2026-01-20T03:00:00Z",
            end: "2026-01-20T04:00:00Z",
        },
        run: events,
    },
    {
        name: "events-delete",
        summary: "A person deletes an event from a Google Calendar.",
        input: googleEventDeleteSchema,
        example: { calendarId: "an@example.test", eventId: "seedconsultation" },
        run: eventsDelete,
    },
    {
        name: "cells",
        summary: "A person types into a cell of a Google Sheet.",
        input: googleCellSchema,
        example: {
            spreadsheetId: "1Pbookings",
            tab: GOOGLE_MESSAGES.vi["seed.tab"] ?? "",
            row: 1,
            column: 1,
            value: GOOGLE_MESSAGES.vi["example.cell"] ?? "",
        },
        run: cells,
    },
    {
        name: "files",
        summary: "A person adds a text file to their Drive.",
        input: googleFileActionSchema,
        example: {
            profileId: "p-an",
            name: GOOGLE_MESSAGES.vi["example.fileName"] ?? "",
            text: GOOGLE_MESSAGES.vi["example.fileText"] ?? "",
        },
        run: files,
    },
    {
        name: "files-delete",
        summary: "A person deletes a file from Drive.",
        input: googleFileDeleteSchema,
        example: { fileId: "1Pnote" },
        run: filesDelete,
    },
    ...GOOGLE_REVIEW_ACTIONS,
]
