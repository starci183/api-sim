import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { eventResource, touchEvent } from "./google-event.policy"
import { googleRefused } from "./google-input.policy"

const SUBJECT: unique symbol = Symbol("google.event.policy")

/** The functions under test. */
interface Subject {
    readonly eventResource: typeof eventResource
    readonly touchEvent: typeof touchEvent
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { eventResource, touchEvent } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"

/** Stops a test whose sample data is not what it expects. */
const fail = (): never => {
    throw googleRefused("the sample data has no such item")
}

describe("the events as Google keeps and shows them", () => {
    it("stamps the change later than every event of the calendar and tells the watchers", async () => {
        const subject = await build()
        const state = googleSeed(new Date(NOW))
        const context = mock<SimulationContext<GoogleState>>({ state })
        context.now.mockReturnValue(new Date(NOW))
        context.emit.mockReturnValue("dlv_1")
        state.channels.push({
            id: "c-1",
            resourceId: "r-1",
            resource: "calendar:an@example.test",
            address: "http://127.0.0.1:9/hook",
            token: null,
            expiresAt: "2026-01-22T03:00:00.000Z",
            messageNumber: 1,
        })
        const calendar = state.calendars[0] ?? fail()
        const [first, second] = calendar.events

        const delivered = subject.touchEvent(context, calendar, first ?? fail(), "app")
        subject.touchEvent(context, calendar, second ?? fail(), "person")

        expect(delivered).toEqual(["dlv_1"])
        expect([first?.updated, first?.lastActor]).toEqual(["2026-01-15T03:00:00.001Z", "app"])
        expect([second?.updated, second?.lastActor]).toEqual(["2026-01-15T03:00:00.002Z", "person"])
    })

    it("shows an event with only the fields it has", async () => {
        const subject = await build()
        const calendar = googleSeed(new Date(NOW)).calendars[0] ?? fail()
        const event = {
            ...(calendar.events[0] ?? fail()),
            summary: "",
            location: "",
            start: "2026-02-01",
            end: "2026-02-02",
        }

        const shown = subject.eventResource(calendar, event)

        expect(shown).toEqual({
            kind: "calendar#event",
            etag: `"${Date.parse(NOW) * 1000}"`,
            id: "seedconsultation",
            status: "confirmed",
            htmlLink: `https://www.google.com/calendar/event?eid=${Buffer.from("seedconsultation an@example.test").toString("base64url")}`,
            created: NOW,
            updated: NOW,
            creator: { email: "an@example.test", self: true },
            organizer: { email: "an@example.test", self: true },
            start: { date: "2026-02-01" },
            end: { date: "2026-02-02" },
            iCalUID: "seedconsultation@google.com",
            reminders: { useDefault: true },
        })
        expect(subject.eventResource(calendar, { ...event, attendees: ["b@example.test"] })).toMatchObject({
            attendees: [{ email: "b@example.test", responseStatus: "needsAction" }],
        })
    })
})
