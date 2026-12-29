import { Test } from "@nestjs/testing"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_FREEBUSY_ROUTE } from "./google-freebusy.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"

const SUBJECT: unique symbol = Symbol("google.freebusy.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async (...scopes: ReadonlyArray<string>) => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push({
        id: "grant-1",
        clientId: "app-1",
        profileId: "p-an",
        scopes: scopes.map((name) => `https://www.googleapis.com/auth/${name}`),
        renewalToken: null,
        revoked: false,
    })
    state.tokens.push({ token: "ya29.an", grantId: "grant-1", expiresAt: "2026-01-15T04:00:00.000Z", valid: true })
    const vendor = { ...GOOGLE_VENDOR, routes: [GOOGLE_FREEBUSY_ROUTE], seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const AUTH = { authorization: "Bearer ya29.an" }

const HOUR = (hour: string) => `2026-02-01T${hour}:00.000Z`

const event = (start: string, end: string, status: "confirmed" | "cancelled" = "confirmed") => ({
    id: `${start}-${end}`,
    summary: "",
    description: "",
    location: "",
    start: HOUR(start),
    end: HOUR(end),
    attendees: [],
    status,
    created: HOUR("00:00"),
    updated: HOUR("00:00"),
    lastActor: "app" as const,
})

describe("freeBusy", () => {
    it("joins overlapping and touching events, clipped to the window, without the cancelled", async () => {
        const { sim, state } = await build("calendar.freebusy")
        state.calendars[0]?.events.push(
            event("08:00", "09:30"),
            event("09:00", "10:00"),
            event("10:00", "10:30"),
            event("12:00", "14:00"),
            event("12:30", "13:00"),
            event("11:00", "11:30", "cancelled"),
            event("15:00", "16:00"),
        )

        const answer = await sim.call("POST", "/calendar/v3/freeBusy", {
            headers: AUTH,
            json: { timeMin: HOUR("09:00"), timeMax: HOUR("13:00"), items: [{ id: "primary" }] },
        })

        expect(answer.json).toEqual({
            kind: "calendar#freeBusy",
            timeMin: HOUR("09:00"),
            timeMax: HOUR("13:00"),
            calendars: {
                primary: {
                    busy: [
                        { start: HOUR("09:00"), end: HOUR("10:30") },
                        { start: HOUR("12:00"), end: HOUR("13:00") },
                    ],
                },
            },
        })
        await sim.close()
    })

    it("marks a calendar the caller cannot see as notFound inside the answer", async () => {
        const { sim } = await build("calendar")

        const answer = await sim.call("POST", "/calendar/v3/freeBusy", {
            headers: AUTH,
            json: { timeMin: HOUR("09:00"), timeMax: HOUR("13:00"), items: [{ id: "binh@example.test" }] },
        })

        expect(answer.json).toMatchObject({
            calendars: { "binh@example.test": { errors: [{ domain: "global", reason: "notFound" }], busy: [] } },
        })
        await sim.close()
    })

    it("refuses a window without offset or without length", async () => {
        const { sim } = await build("calendar")
        const ask = (timeMin: string, timeMax: string) =>
            sim.call("POST", "/calendar/v3/freeBusy", { headers: AUTH, json: { timeMin, timeMax, items: [] } })

        const local = await ask("2026-02-01T09:00:00", HOUR("13:00"))
        const empty = await ask(HOUR("09:00"), HOUR("09:00"))

        expect([local.status, empty.status]).toEqual([400, 400])
        expect(empty.json).toMatchObject({ error: { errors: [{ reason: "timeRangeEmpty" }] } })
        await sim.close()
    })
})
