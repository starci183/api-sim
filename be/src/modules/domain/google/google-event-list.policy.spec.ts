import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"
import type { GoogleCalendar, GoogleEvent } from "./google.contracts"
import { listEvents } from "./google-event-list.policy"

const SUBJECT: unique symbol = Symbol("google.event.list.policy")

/** The functions under test. */
interface Subject {
    readonly listEvents: typeof listEvents
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { listEvents } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse("2026-01-15T03:00:00Z")

const requestOf = (query: string) => mock<SimulationRequest>({ query: new URLSearchParams(query) })

const eventOf = (id: string, hour: string, updated: string, over: Partial<GoogleEvent> = {}): GoogleEvent => ({
    id,
    summary: id,
    description: "",
    location: "",
    start: `2026-02-01T${hour}:00:00.000Z`,
    end: `2026-02-01T${hour}:45:00.000Z`,
    attendees: [],
    status: "confirmed",
    created: updated,
    updated,
    lastActor: "app",
    ...over,
})

const calendarOf = (): GoogleCalendar => ({
    id: "an@example.test",
    profileId: "p-an",
    summary: "an@example.test",
    timeZone: "Asia/Ho_Chi_Minh",
    primary: true,
    events: [
        eventOf("late", "05", "2026-01-09T00:00:00.000Z"),
        eventOf("early", "02", "2026-01-11T00:00:00.000Z", { location: "Room 1" }),
        eventOf("gone", "03", "2026-01-12T00:00:00.000Z", { status: "cancelled" }),
    ],
})

const memberOf = (answer: SimulationResponse, name: string): unknown =>
    isRecord(answer.json) ? answer.json[name] : undefined

const idsOf = (answer: SimulationResponse): ReadonlyArray<unknown> => {
    const items = memberOf(answer, "items")
    return Array.isArray(items) ? items.map((item: unknown) => (isRecord(item) ? item.id : undefined)) : []
}

describe("the list of events", () => {
    it("lists the living events inside the window, by overlap and by text", async () => {
        const subject = await build()
        const list = (query: string) => idsOf(subject.listEvents(requestOf(query), calendarOf(), NOW))

        expect(list("")).toEqual(["late", "early"])
        expect(list("showDeleted=true")).toEqual(["late", "early", "gone"])
        expect(list("timeMin=2026-02-01T03:00:00Z")).toEqual(["late"])
        expect(list("timeMax=2026-02-01T03:00:00Z")).toEqual(["early"])
        expect(list("timeMin=2026-02-01T02:30:00Z&timeMax=2026-02-01T05:30:00Z")).toEqual(["late", "early"])
        expect(list("q=ROOM")).toEqual(["early"])
    })

    it("orders by start only with singleEvents, and by the last change", async () => {
        const subject = await build()
        const answer = (query: string) => subject.listEvents(requestOf(query), calendarOf(), NOW)

        expect(idsOf(answer("orderBy=startTime&singleEvents=true"))).toEqual(["early", "late"])
        expect(idsOf(answer("orderBy=updated"))).toEqual(["late", "early"])
        expect(answer("orderBy=startTime").status).toBe(400)
        expect(answer("orderBy=summary").status).toBe(400)
    })

    it("refuses a time without offset and an empty window", async () => {
        const subject = await build()
        const status = (query: string) => subject.listEvents(requestOf(query), calendarOf(), NOW)

        expect(status("timeMin=2026-02-01T00:00:00").status).toBe(400)
        expect(status("timeMax=tomorrow").status).toBe(400)
        expect(status("timeMin=2026-02-02T00:00:00Z&timeMax=2026-02-02T00:00:00Z").json).toMatchObject({
            error: { errors: [{ reason: "timeRangeEmpty" }] },
        })
    })
})

describe("the pages and sync tokens of events", () => {
    it("pages with a token and ends with a sync token at the newest change", async () => {
        const subject = await build()
        const page = (query: string) => subject.listEvents(requestOf(query), calendarOf(), NOW)

        const first = page("maxResults=1")
        const rest = page("maxResults=1&pageToken=1")

        expect([idsOf(first), memberOf(first, "nextPageToken"), memberOf(first, "nextSyncToken")]).toEqual([
            ["late"],
            "1",
            undefined,
        ])
        expect([idsOf(rest), memberOf(rest, "nextPageToken")]).toEqual([["early"], undefined])
        expect(memberOf(rest, "nextSyncToken")).toBe(`sync_${Date.parse("2026-01-12T00:00:00Z")}_${NOW}`)
        expect(memberOf(rest, "updated")).toBe("2026-01-12T00:00:00.000Z")
        for (const query of ["maxResults=0", "maxResults=x", "pageToken=-1", "pageToken=1.5"])
            expect(page(query).status).toBe(400)
    })

    it("answers a sync token with what changed since, the deleted ones too", async () => {
        const subject = await build()
        const since = `syncToken=sync_${Date.parse("2026-01-10T00:00:00Z")}_${NOW}`

        expect(idsOf(subject.listEvents(requestOf(since), calendarOf(), NOW))).toEqual(["early", "gone"])
    })

    it("refuses a sync token with a filter, and ends one that is old or unreadable", async () => {
        const subject = await build()
        const answer = (query: string, now = NOW) => subject.listEvents(requestOf(query), calendarOf(), now)
        const token = `syncToken=sync_0_${NOW}`

        for (const filter of ["timeMin=x", "timeMax=x", "orderBy=updated", "q=a", "updatedMin=x"])
            expect(answer(`${token}&${filter}`).status).toBe(400)
        expect(answer(token, NOW + 7 * DAY).status).toBe(200)
        expect(answer(token, NOW + 7 * DAY + 1).status).toBe(410)
        expect(answer("syncToken=nonsense").json).toMatchObject({
            error: { errors: [{ reason: "fullSyncRequired" }] },
        })
    })

    it("dates an empty calendar at the time of the call", async () => {
        const subject = await build()
        const empty = { ...calendarOf(), events: [] }

        const answer = subject.listEvents(requestOf(""), empty, NOW)

        expect([memberOf(answer, "updated"), memberOf(answer, "nextSyncToken")]).toEqual([
            new Date(NOW).toISOString(),
            `sync_0_${NOW}`,
        ])
    })
})
