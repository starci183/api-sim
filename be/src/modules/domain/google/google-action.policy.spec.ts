import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_ACTIONS } from "./google-action.policy"
import { googleRefused } from "./google-input.policy"

const SUBJECT: unique symbol = Symbol("google.action.policy")

/** The functions under test. */
interface Subject {
    readonly GOOGLE_ACTIONS: typeof GOOGLE_ACTIONS
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ GOOGLE_ACTIONS }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const AN = { id: "p-an", name: "Nguyen Thi An", email: "an@example.test", phone: "84900000001", color: "teal" }

/** One open sign-in page of an app that asked for e-mail and the calendar. */
const contextOf = () => {
    const state = googleSeed(new Date(NOW))
    state.signInRequests.push({
        id: "req.bi0x",
        clientId: "app-1",
        redirectUri: "http://127.0.0.1:3000/cb",
        state: "xyz",
        scopes: ["email", "calendar"],
        offline: true,
        codeChallenge: null,
        loginHint: null,
        at: NOW,
    })
    const context = mock<SimulationContext<GoogleState>>({ state, profiles: [AN] })
    context.now.mockReturnValue(new Date(NOW))
    context.randomHex.mockReturnValue("f00d")
    return context
}

const actionOf = (subject: Subject, name: string) => {
    const action = subject.GOOGLE_ACTIONS.find((candidate) => candidate.name === name)
    if (!action) throw googleRefused(`there is no action ${name}`)
    return action
}

/** The refusal of an action whose sentence holds these words. */
const refusal = (words: string, code = "GOOGLE_INPUT_INVALID") => ({ code, params: { message: new RegExp(words) } })

describe("what the person does at Google", () => {
    it("gives the app a ten-minute code on allow, with its state, nonce and ticked scopes", async () => {
        const subject = await build()
        const context = contextOf()
        const input = { requestId: "req.bi0x", allow: true, profileId: "p-an", scopes: ["email"] }

        const outcome = await actionOf(subject, "sign-in").run(input, context)

        expect(outcome.result).toEqual({
            redirectTo: "http://127.0.0.1:3000/cb?state=xyz&code=4%2F0sim_f00d.bi0x&scope=email",
        })
        expect(context.state.codes).toEqual([
            {
                code: "4/0sim_f00d.bi0x",
                clientId: "app-1",
                redirectUri: "http://127.0.0.1:3000/cb",
                profileId: "p-an",
                scopes: ["email"],
                offline: true,
                codeChallenge: null,
                expiresAt: "2026-01-15T03:10:00.000Z",
            },
        ])
        expect(context.state.signInRequests).toEqual([])
    })

    it("sends access_denied on refusal and closes the page", async () => {
        const subject = await build()
        const context = contextOf()
        const signIn = actionOf(subject, "sign-in")

        const outcome = await signIn.run({ requestId: "req.bi0x", allow: false }, context)

        expect(outcome.result).toEqual({ redirectTo: "http://127.0.0.1:3000/cb?state=xyz&error=access_denied" })
        expect(context.state.codes).toEqual([])
        await expect(
            Promise.resolve().then(() => signIn.run({ requestId: "req.bi0x", allow: false }, context)),
        ).rejects.toMatchObject(refusal("no longer open", "GOOGLE_PAGE_CLOSED"))
    })

    it("refuses an allow without a known person or with scopes the app did not ask for", async () => {
        const subject = await build()
        const context = contextOf()
        const signIn = actionOf(subject, "sign-in")
        const allow = { requestId: "req.bi0x", allow: true }

        await expect(Promise.resolve().then(() => signIn.run(allow, context))).rejects.toMatchObject(
            refusal("Choose a profile.", "GOOGLE_PROFILE_NOT_CHOSEN"),
        )
        await expect(
            Promise.resolve().then(() => signIn.run({ ...allow, profileId: "p-no" }, context)),
        ).rejects.toMatchObject(refusal("Choose a profile.", "GOOGLE_PROFILE_NOT_CHOSEN"))
        for (const scopes of [[], ["openid"]])
            await expect(
                Promise.resolve().then(() => signIn.run({ ...allow, profileId: "p-an", scopes }, context)),
            ).rejects.toMatchObject(refusal("Allow at least one", "GOOGLE_SCOPES_REFUSED"))
        await expect(Promise.resolve().then(() => signIn.run({}, context))).rejects.toMatchObject(refusal("^Send "))
    })
})

describe("the events the person writes", () => {
    it("creates an event for the person and changes only what was given", async () => {
        const subject = await build()
        const context = contextOf()
        const events = actionOf(subject, "events")
        const calendarId = "an@example.test"

        await events.run(
            { calendarId, summary: "By hand", start: "2026-02-03T08:00:00+07:00", end: "2026-02-03T09:00:00+07:00" },
            context,
        )
        await events.run({ calendarId, eventId: "f00d", summary: "Renamed" }, context)

        expect(context.state.calendars[0]?.events.at(-1)).toMatchObject({
            id: "f00d",
            summary: "Renamed",
            start: "2026-02-03T01:00:00.000Z",
            end: "2026-02-03T02:00:00.000Z",
            lastActor: "person",
        })
        expect(context.state.calendars[0]?.events).toHaveLength(3)
    })

    it("refuses an unknown calendar or event and a time that does not fit", async () => {
        const subject = await build()
        const context = contextOf()
        const events = actionOf(subject, "events")
        const calendarId = "an@example.test"

        await expect(Promise.resolve().then(() => events.run({ calendarId: "no" }, context))).rejects.toMatchObject(
            refusal("no calendar", "GOOGLE_CALENDAR_MISSING"),
        )
        await expect(
            Promise.resolve().then(() => events.run({ calendarId, eventId: "no" }, context)),
        ).rejects.toMatchObject(refusal("no event", "GOOGLE_EVENT_MISSING"))
        await expect(Promise.resolve().then(() => events.run({ calendarId }, context))).rejects.toMatchObject(
            refusal("Missing start time.", "GOOGLE_TIME_REFUSED"),
        )
        await expect(
            Promise.resolve().then(() => events.run({ calendarId, start: "2026-02-03", end: "2026-02-02" }, context)),
        ).rejects.toMatchObject(refusal("time range is empty", "GOOGLE_TIME_REFUSED"))
    })

    it("deletes an event once, keeping it as cancelled", async () => {
        const subject = await build()
        const context = contextOf()
        const remove = actionOf(subject, "events-delete")
        const input = { calendarId: "an@example.test", eventId: "seeddelivery" }

        await remove.run(input, context)

        expect(context.state.calendars[0]?.events[1]?.status).toBe("cancelled")
        await expect(Promise.resolve().then(() => remove.run(input, context))).rejects.toMatchObject(
            refusal("no event", "GOOGLE_EVENT_MISSING"),
        )
    })
})

describe("the cells and files the person writes", () => {
    it("types into a cell of a tab that is there", async () => {
        const subject = await build()
        const context = contextOf()
        const cells = actionOf(subject, "cells")
        const tab = context.state.spreadsheets[0]?.tabs[0]?.title ?? ""
        const input = { spreadsheetId: "1Pbookings", tab, row: 2, column: 1, value: "x" }

        await cells.run(input, context)

        expect(context.state.spreadsheets[0]?.tabs[0]?.rows[2]).toEqual(["", "x"])
        expect(context.state.changes).toMatchObject([{ fileId: "1Pbookings" }])
        await expect(Promise.resolve().then(() => cells.run({ ...input, tab: "no" }, context))).rejects.toMatchObject(
            refusal("no such spreadsheet", "GOOGLE_SHEET_MISSING"),
        )
        await expect(
            Promise.resolve().then(() => cells.run({ ...input, spreadsheetId: "no" }, context)),
        ).rejects.toMatchObject(refusal("no such spreadsheet", "GOOGLE_SHEET_MISSING"))
        await expect(Promise.resolve().then(() => cells.run({ ...input, row: -1 }, context))).rejects.toMatchObject(
            refusal("^Send "),
        )
    })

    it("adds a text file for a person and deletes it for good", async () => {
        const subject = await build()
        const context = contextOf()

        await actionOf(subject, "files").run({ profileId: "p-an", name: "a.txt", text: "a" }, context)
        const added = context.state.files.at(-1)
        await actionOf(subject, "files-delete").run({ fileId: "1Pf00d" }, context)

        expect(added).toMatchObject({ id: "1Pf00d", mimeType: "text/plain", content: "YQ==", lastActor: "person" })
        expect(context.state.files).toHaveLength(3)
        await expect(
            Promise.resolve().then(() =>
                actionOf(subject, "files").run({ profileId: "p-no", name: "a", text: "" }, context),
            ),
        ).rejects.toMatchObject(refusal("no such profile", "GOOGLE_PROFILE_MISSING"))
        await expect(
            Promise.resolve().then(() => actionOf(subject, "files-delete").run({ fileId: "1Pf00d" }, context)),
        ).rejects.toMatchObject(refusal("no file", "GOOGLE_FILE_MISSING"))
    })
})
