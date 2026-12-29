import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import { createSimulationHarness, simulationProviders } from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_CALENDAR_ROUTES } from "./google-calendar.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.calendar.policy")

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
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_CALENDAR_ROUTES, seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const AUTH = { authorization: "Bearer ya29.an" }

/** One member of an answer, by names and list places. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const EVENTS = "/calendar/v3/calendars/primary/events"

const booking = (over: Record<string, unknown> = {}) => ({
    summary: "Khach A",
    start: { dateTime: "2026-02-01T10:00:00+07:00" },
    end: { dateTime: "2026-02-01T10:30:00+07:00" },
    ...over,
})

describe("the Calendar API", () => {
    it("lists the caller's own calendars", async () => {
        const { sim } = await build("calendar.readonly")

        const answer = await sim.call("GET", "/calendar/v3/users/me/calendarList", { headers: AUTH })

        expect(answer.json).toEqual({
            kind: "calendar#calendarList",
            items: [
                {
                    kind: "calendar#calendarListEntry",
                    id: "an@example.test",
                    summary: "an@example.test",
                    timeZone: "Asia/Ho_Chi_Minh",
                    accessRole: "owner",
                    selected: true,
                    primary: true,
                },
            ],
        })
        await sim.close()
    })

    it("answers 404 for another person's calendar and an event that is not there", async () => {
        const { sim } = await build("calendar")

        const other = await sim.call("GET", "/calendar/v3/calendars/binh%40example.test/events", { headers: AUTH })
        const missing = await sim.call("GET", `${EVENTS}/nothing`, { headers: AUTH })
        const patched = await sim.call("PATCH", `${EVENTS}/nothing`, { headers: AUTH, json: {} })
        const removed = await sim.call("DELETE", `${EVENTS}/nothing`, { headers: AUTH })

        expect([other.status, missing.status, patched.status, removed.status]).toEqual([404, 404, 404, 404])
        await sim.close()
    })

    it("keeps a read-only caller from writing", async () => {
        const { sim, state } = await build("calendar.readonly")

        const answer = await sim.call("POST", EVENTS, { headers: AUTH, json: booking() })

        expect([answer.status, at(answer.json, "error", "status")]).toEqual([403, "PERMISSION_DENIED"])
        expect(state.calendars[0]?.events).toHaveLength(2)
        await sim.close()
    })

    it("inserts an event under the id the app chose, once", async () => {
        const { sim, state } = await build("calendar.events")

        const made = await sim.call("POST", EVENTS, { headers: AUTH, json: booking({ id: "abcde" }) })
        const twice = await sim.call("POST", EVENTS, { headers: AUTH, json: booking({ id: "abcde" }) })
        const read = await sim.call("GET", `${EVENTS}/abcde`, { headers: AUTH })

        expect(made.json).toMatchObject({ id: "abcde", start: { dateTime: "2026-02-01T10:00:00+07:00" } })
        expect([twice.status, at(twice.json, "error", "errors", 0, "reason")]).toEqual([409, "duplicate"])
        expect(read.json).toEqual(made.json)
        expect(state.calendars[0]?.events).toHaveLength(3)
        await sim.close()
    })
})

describe("the Calendar API writes", () => {
    it("refuses a body that is wrong or a time that does not fit, and keeps nothing", async () => {
        const { sim, state } = await build("calendar")
        const reason = async (json: unknown) => {
            const answer = await sim.call("POST", EVENTS, { headers: AUTH, json })
            return [answer.status, at(answer.json, "error", "errors", 0, "reason")]
        }

        const bad = [
            await reason(booking({ id: "UPPER" })),
            await reason(booking({ start: undefined })),
            await reason(booking({ end: { dateTime: "2026-02-01T09:00:00+07:00" } })),
            await reason(booking({ end: { date: "2026-02-02" } })),
        ]
        const patch = await sim.call("PATCH", `${EVENTS}/seeddelivery`, {
            headers: AUTH,
            json: { end: { dateTime: "2020-01-01T00:00:00Z" } },
        })

        expect(bad).toEqual([
            [400, "invalid"],
            [400, "required"],
            [400, "timeRangeEmpty"],
            [400, "invalid"],
        ])
        expect(patch.status).toBe(400)
        expect(state.calendars[0]?.events.map((event) => event.id)).toEqual(["seedconsultation", "seeddelivery"])
        await sim.close()
    })

    it("patches the fields given, and replaces the whole event on update", async () => {
        const { sim } = await build("calendar")
        const path = `${EVENTS}/seeddelivery`

        const patched = await sim.call("PATCH", path, { headers: AUTH, json: { location: "Here" } })
        const replaced = await sim.call("PUT", path, { headers: AUTH, json: booking() })
        const empty = await sim.call("PUT", path, { headers: AUTH, json: {} })

        expect(at(patched.json, "summary")).toBe(GOOGLE_MESSAGES.vi["seed.eventDelivery"])
        expect(patched.json).toMatchObject({ location: "Here", created: "2026-01-15T03:00:00.000Z" })
        expect(replaced.json).toMatchObject({ summary: "Khach A", created: "2026-01-15T03:00:00.000Z" })
        expect(at(replaced.json, "location")).toBeUndefined()
        expect(empty.status).toBe(400)
        await sim.close()
    })

    it("cancels on delete and answers 410 the second time", async () => {
        const { sim, state } = await build("calendar")

        const first = await sim.call("DELETE", `${EVENTS}/seeddelivery`, { headers: AUTH })
        const second = await sim.call("DELETE", `${EVENTS}/seeddelivery`, { headers: AUTH })

        expect([first.status, second.status, at(second.json, "error", "errors", 0, "reason")]).toEqual([
            204,
            410,
            "deleted",
        ])
        expect(state.calendars[0]?.events[1]?.status).toBe("cancelled")
        await sim.close()
    })
})
