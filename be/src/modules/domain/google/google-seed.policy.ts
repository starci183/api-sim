import type { GoogleEvent, GoogleFile, GoogleState } from "./google.contracts"
import { primaryCalendar } from "./google-account.policy"
import { googleSeedLocation } from "./google-review-seed.policy"
import { GOOGLE_FOLDER_TYPE, GOOGLE_SEED_OWNERS, GOOGLE_SHEET_TYPE } from "./google.templates"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

const text = (key: string): string => GOOGLE_MESSAGES.vi[key] ?? ""

/** A sample event some days ahead, one hour long. */
const seedEvent = (now: Date, id: string, summary: string, days: number): GoogleEvent => {
    const start = now.getTime() + days * DAY_MS
    return {
        id,
        summary,
        description: "",
        location: text("seed.eventLocation"),
        start: new Date(start).toISOString(),
        end: new Date(start + HOUR_MS).toISOString(),
        attendees: [],
        status: "confirmed",
        created: now.toISOString(),
        updated: now.toISOString(),
        lastActor: "person",
    }
}

const seedFile = (
    now: Date,
    file: Pick<GoogleFile, "id" | "name" | "mimeType" | "parentId" | "content">,
): GoogleFile => ({
    ...file,
    profileId: "p-an",
    created: now.toISOString(),
    modified: now.toISOString(),
    trashed: false,
    lastActor: "person",
})

/** The sample data: three accounts with calendars, and the shop of the first with its Drive and its reviews. */
export const googleSeed = (now: Date): GoogleState => {
    const calendars = GOOGLE_SEED_OWNERS.map((profile) => primaryCalendar(profile))
    calendars[0]?.events.push(
        seedEvent(now, "seedconsultation", text("seed.eventConsultation"), 1),
        seedEvent(now, "seeddelivery", text("seed.eventDelivery"), 2),
    )
    return {
        calendars,
        files: [
            seedFile(now, {
                id: "1Pfolder",
                name: text("seed.folder"),
                mimeType: GOOGLE_FOLDER_TYPE,
                parentId: null,
                content: null,
            }),
            seedFile(now, {
                id: "1Pnote",
                name: text("seed.noteName"),
                mimeType: "text/plain",
                parentId: "1Pfolder",
                content: Buffer.from(text("seed.noteText")).toString("base64"),
            }),
            seedFile(now, {
                id: "1Pbookings",
                name: text("seed.spreadsheet"),
                mimeType: GOOGLE_SHEET_TYPE,
                parentId: "1Pfolder",
                content: null,
            }),
        ],
        spreadsheets: [
            {
                id: "1Pbookings",
                tabs: [
                    {
                        title: text("seed.tab"),
                        rows: [
                            [text("seed.headDate"), text("seed.headCustomer"), text("seed.headService")],
                            [
                                new Date(now.getTime() + DAY_MS).toISOString().slice(0, 10),
                                text("seed.rowCustomer"),
                                text("seed.rowService"),
                            ],
                        ],
                        appRows: [],
                    },
                ],
            },
        ],
        locations: [googleSeedLocation(now)],
        quotas: [],
        changes: [],
        channels: [],
        signInRequests: [],
        codes: [],
        grants: [],
        tokens: [],
    }
}
