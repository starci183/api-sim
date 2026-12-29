import { z } from "zod"

const TEXT_MAX = 10_000
const ID_MAX = 1024
const LIST_MAX = 100
const ROWS_MAX = 5000

const id = z.string().max(ID_MAX)
const text = z.string().max(TEXT_MAX)

/** A schema that reads a `T`. */
export type GoogleReader<T> = z.ZodType<T>

/** The start or end of an event: an instant, or a plain date for a whole day. */
export interface GoogleWhen {
    /** The instant, RFC 3339. */
    readonly dateTime?: string | null | undefined
    /** The day, `yyyy-mm-dd`. */
    readonly date?: string | null | undefined
    /** The zone of a `dateTime` without offset. */
    readonly timeZone?: string | null | undefined
}

const when: GoogleReader<GoogleWhen> = z.object({
    dateTime: z.string().max(ID_MAX).nullish(),
    date: z.iso.date().max(ID_MAX).nullish(),
    timeZone: z.string().max(ID_MAX).nullish(),
})

/** One invited address. */
export interface GoogleGuest {
    /** The address. */
    readonly email: string
}

/** The body of an event insert, patch or update; every field may be left out of a patch. */
export interface GoogleEventBody {
    /** The id the app chose, only on insert. */
    readonly id?: string | undefined
    /** The title. */
    readonly summary?: string | null | undefined
    /** The notes. */
    readonly description?: string | null | undefined
    /** The place. */
    readonly location?: string | null | undefined
    /** When it starts. */
    readonly start?: GoogleWhen | undefined
    /** When it ends. */
    readonly end?: GoogleWhen | undefined
    /** Who is invited. */
    readonly attendees?: ReadonlyArray<GoogleGuest> | null | undefined
    /** The state of the event. */
    readonly status?: "confirmed" | "tentative" | "cancelled" | undefined
}

/** The body of an event. */
export const googleEventSchema: GoogleReader<GoogleEventBody> = z.object({
    id: z
        .string()
        .max(ID_MAX)
        .regex(/^[a-v0-9]{5,1024}$/)
        .optional(),
    summary: text.nullish(),
    description: text.nullish(),
    location: text.nullish(),
    start: when.optional(),
    end: when.optional(),
    attendees: z
        .array(z.object({ email: id }))
        .max(LIST_MAX)
        .nullish(),
    status: z.enum(["confirmed", "tentative", "cancelled"]).optional(),
})

/** One calendar named in a free/busy question. */
export interface GoogleBusyItem {
    /** The calendar id or `primary`. */
    readonly id: string
}

/** The body of `freeBusy`. */
export interface GoogleBusyBody {
    /** From. */
    readonly timeMin: string
    /** To. */
    readonly timeMax: string
    /** Which calendars. */
    readonly items: ReadonlyArray<GoogleBusyItem>
}

/** The body of `freeBusy`. */
export const googleBusySchema: GoogleReader<GoogleBusyBody> = z.object({
    timeMin: z.iso.datetime({ offset: true }).max(ID_MAX),
    timeMax: z.iso.datetime({ offset: true }).max(ID_MAX),
    items: z.array(z.object({ id })).max(LIST_MAX),
})

/** The extra settings of a watch. */
export interface GoogleWatchParams {
    /** Lifetime in seconds. */
    readonly ttl?: string | undefined
}

/** The body of a watch. */
export interface GoogleWatchBody {
    /** The channel id the app chose. */
    readonly id: string
    /** Always a web hook. */
    readonly type: "web_hook" | "webhook"
    /** Where notices go. */
    readonly address: string
    /** Sent back with every notice. */
    readonly token?: string | undefined
    /** Extra settings. */
    readonly params?: GoogleWatchParams | undefined
    /** The wished end, ms since 1970. */
    readonly expiration?: string | number | undefined
}

/** The body of a watch. */
export const googleWatchSchema: GoogleReader<GoogleWatchBody> = z.object({
    id: z.string().min(1).max(64),
    type: z.enum(["web_hook", "webhook"]),
    address: z.url({ protocol: /^https?$/ }).max(ID_MAX),
    token: z.string().max(256).optional(),
    params: z.object({ ttl: z.string().max(ID_MAX).regex(/^\d+$/).optional() }).optional(),
    expiration: z.union([z.string().max(ID_MAX).regex(/^\d+$/), z.number()]).optional(),
})

/** The body of `channels/stop`. */
export interface GoogleStopBody {
    /** The channel. */
    readonly id: string
    /** The watched resource, as the watch answered it. */
    readonly resourceId: string
}

/** The body of `channels/stop`. */
export const googleStopSchema: GoogleReader<GoogleStopBody> = z.object({ id, resourceId: id })

/** The metadata of a Drive file as an app sends it. */
export interface GoogleFileBody {
    /** The file name. */
    readonly name?: string | undefined
    /** The mime type. */
    readonly mimeType?: string | undefined
    /** The folder. */
    readonly parents?: ReadonlyArray<string> | undefined
    /** In the bin or not. */
    readonly trashed?: boolean | undefined
}

/** The metadata of a Drive file. */
export const googleFileSchema: GoogleReader<GoogleFileBody> = z.object({
    name: text.optional(),
    mimeType: id.optional(),
    parents: z.array(id).max(1).optional(),
    trashed: z.boolean().optional(),
})

/** One cell as an app writes it; null leaves the cell as it is. */
export type GoogleCellValue = string | number | boolean | null

/** The body of a values write. */
export interface GoogleValuesBody {
    /** The rows to write. */
    readonly values: ReadonlyArray<ReadonlyArray<GoogleCellValue>>
}

/** The body of a values update or append. */
export const googleValuesSchema: GoogleReader<GoogleValuesBody> = z.object({
    values: z.array(z.array(z.union([text, z.number(), z.boolean(), z.null()])).max(LIST_MAX)).max(ROWS_MAX),
})

/** The read body of `POST /_sim/google/sign-in`. */
export interface GoogleSignInBody {
    /** Which sign-in page is answered. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
    /** Who signs in; needed to allow. */
    readonly profileId?: string | undefined
    /** The scopes ticked; all asked for when absent. */
    readonly scopes?: ReadonlyArray<string> | undefined
}

/** The body of `sign-in`. */
export const googleSignInSchema: GoogleReader<GoogleSignInBody> = z.strictObject({
    requestId: text.meta({
        description: "The sign-in page the app opened.",
        "x-sim-source": "signInRequests",
    }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
    profileId: id.optional().meta({
        description: "Who signs in; needed to allow.",
        "x-sim-source": "profiles",
    }),
    scopes: z
        .array(
            id.meta({
                "x-sim-source": "signInRequests.scopes",
            }),
        )
        .max(LIST_MAX)
        .optional()
        .meta({ description: "The permissions ticked; all the app asked for when absent." }),
})

/** The read body of `events`. */
export interface GoogleEventActionBody {
    /** The calendar. */
    readonly calendarId: string
    /** The event to change; absent creates one. */
    readonly eventId?: string | undefined
    /** The title. */
    readonly summary?: string | undefined
    /** When it starts. */
    readonly start?: string | undefined
    /** When it ends. */
    readonly end?: string | undefined
}

const moment = z.union([z.iso.date().max(ID_MAX), z.iso.datetime({ offset: true }).max(ID_MAX)])

/** The body of `events`. */
export const googleEventActionSchema: GoogleReader<GoogleEventActionBody> = z.strictObject({
    calendarId: id.meta({
        description: "The calendar.",
        "x-sim-source": "calendars",
    }),
    eventId: id.optional().meta({
        description: "The event to change; a new event when absent.",
        "x-sim-source": "calendars.events",
    }),
    summary: text.optional().meta({ description: "The title of the event." }),
    start: moment.optional().meta({ description: "Start: an instant with offset, or a date for a whole day." }),
    end: moment.optional().meta({ description: "End, in the same form as start." }),
})

/** The read body of `events-delete`. */
export interface GoogleEventDeleteBody {
    /** The calendar. */
    readonly calendarId: string
    /** The event. */
    readonly eventId: string
}

/** The body of `events-delete`. */
export const googleEventDeleteSchema: GoogleReader<GoogleEventDeleteBody> = z.strictObject({
    calendarId: id.meta({
        description: "The calendar.",
        "x-sim-source": "calendars",
    }),
    eventId: id.meta({
        description: "The event to delete.",
        "x-sim-source": "calendars.events",
    }),
})

/** The read body of `cells`. */
export interface GoogleCellBody {
    /** The spreadsheet. */
    readonly spreadsheetId: string
    /** The tab title. */
    readonly tab: string
    /** Row, 0 is the first. */
    readonly row: number
    /** Column, 0 is A. */
    readonly column: number
    /** What the person typed. */
    readonly value: string
}

/** The body of `cells`. */
export const googleCellSchema: GoogleReader<GoogleCellBody> = z.strictObject({
    spreadsheetId: id.meta({
        description: "The spreadsheet.",
        "x-sim-source": "spreadsheets",
    }),
    tab: id.meta({
        description: "The title of the tab.",
        "x-sim-source": "spreadsheets.tabs.title",
    }),
    row: z.number().int().nonnegative().max(ROWS_MAX).meta({ description: "Row number; 0 is the first." }),
    column: z.number().int().nonnegative().max(LIST_MAX).meta({ description: "Column number; 0 is column A." }),
    value: text.meta({ description: "What the person types into the cell." }),
})

/** The read body of `files`. */
export interface GoogleFileActionBody {
    /** Whose Drive. */
    readonly profileId: string
    /** The file name. */
    readonly name: string
    /** The text it holds. */
    readonly text: string
}

/** The body of `files`. */
export const googleFileActionSchema: GoogleReader<GoogleFileActionBody> = z.strictObject({
    profileId: id.meta({
        description: "Whose Drive.",
        "x-sim-source": "profiles",
    }),
    name: z.string().min(1).max(ID_MAX).meta({ description: "The file name." }),
    text: text.meta({ description: "The text the file holds." }),
})

/** The read body of `files-delete`. */
export interface GoogleFileDeleteBody {
    /** The file. */
    readonly fileId: string
}

/** The body of `files-delete`. */
export const googleFileDeleteSchema: GoogleReader<GoogleFileDeleteBody> = z.strictObject({
    fileId: id.meta({
        description: "The file to delete.",
        "x-sim-source": "files",
    }),
})
