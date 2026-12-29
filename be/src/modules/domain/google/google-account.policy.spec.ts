import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { accountOf, calendarOf, primaryCalendar } from "./google-account.policy"

const SUBJECT: unique symbol = Symbol("google.account.policy")

/** The functions under test. */
interface Subject {
    readonly accountOf: typeof accountOf
    readonly calendarOf: typeof calendarOf
    readonly primaryCalendar: typeof primaryCalendar
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { accountOf, calendarOf, primaryCalendar } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const AN = {
    id: "p-an",
    name: "Nguyen Thi An",
    email: "an@example.test",
    phone: "84900000001",
    color: "teal",
}

describe("the calendar accounts", () => {
    it("makes the primary calendar of a person once, empty and named by their address", async () => {
        const subject = await build()
        const context = mock<SimulationContext<GoogleState>>({ state: googleSeed(new Date(NOW)) })
        const newcomer = { ...AN, id: "p-dung", email: "dung@example.test" }

        subject.accountOf(context, newcomer)
        subject.accountOf(context, newcomer)
        subject.accountOf(context, AN)

        expect(context.state.calendars.map((calendar) => calendar.id)).toEqual([
            "an@example.test",
            "binh@example.test",
            "chi@example.test",
            "dung@example.test",
        ])
        expect(context.state.calendars.at(-1)).toEqual(subject.primaryCalendar(newcomer))
        expect(subject.primaryCalendar(newcomer)).toMatchObject({ profileId: "p-dung", primary: true, events: [] })
    })

    it("finds a calendar by id or `primary`, only among the caller's own", async () => {
        const subject = await build()
        const state = googleSeed(new Date(NOW))
        expect(subject.calendarOf(state, "p-an", "primary")?.id).toBe("an@example.test")
        expect(subject.calendarOf(state, "p-an", "an@example.test")?.id).toBe("an@example.test")
        expect(subject.calendarOf(state, "p-an", "binh@example.test")).toBeUndefined()
        expect(subject.calendarOf(state, "p-nobody", "primary")).toBeUndefined()
        expect(subject.calendarOf(state, "p-an", "")).toBeUndefined()
    })
})
