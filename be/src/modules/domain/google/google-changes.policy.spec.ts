import { googleGrant, googleToken } from "@tests/fixtures/builders/google.builder"
import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_CHANGES_ROUTES } from "./google-changes.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"

const SUBJECT: unique symbol = Symbol("google.changes.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async (...scopes: ReadonlyArray<string>) => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push(googleGrant({ scopes: scopes.map((name) => `https://www.googleapis.com/auth/${name}`) }))
    state.tokens.push(googleToken())
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_CHANGES_ROUTES, seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const AUTH = { authorization: "Bearer ya29.an" }

const AT = "2026-01-15T03:00:00.000Z"

/** An's changes of the note and of a removed file of hers, around one of another person. */
const CHANGES = [
    { profileId: "p-an", fileId: "1Pnote", at: AT, removed: false },
    { profileId: "p-binh", fileId: "1Pother", at: AT, removed: false },
    { profileId: "p-an", fileId: "1Pold", at: AT, removed: true },
    { profileId: "p-an", fileId: "1Aold", at: AT, removed: true },
]

afterEach(stopSimulations)

describe("the Drive changes", () => {
    it("starts at the end of the list and answers the caller's changes after a token", async () => {
        const { sim, state } = await build("drive.readonly")
        state.changes.push(...CHANGES)

        const start = await sim.call("GET", "/drive/v3/changes/startPageToken", { headers: AUTH })
        const list = await sim.call("GET", "/drive/v3/changes", { headers: AUTH, query: { pageToken: "1" } })

        expect(start.json).toEqual({ kind: "drive#startPageToken", startPageToken: "4" })
        expect(list.json).toEqual({
            kind: "drive#changeList",
            newStartPageToken: "4",
            changes: ["1Pold", "1Aold"].map((fileId) => ({
                kind: "drive#change",
                changeType: "file",
                type: "file",
                fileId,
                time: AT,
                removed: true,
            })),
        })
        await sim.close()
    })

    it("pages with the place after the last change read", async () => {
        const { sim, state } = await build("drive")
        state.changes.push(...CHANGES)
        const page = (pageToken: string) =>
            sim.call("GET", "/drive/v3/changes", { headers: AUTH, query: { pageToken, pageSize: "2" } })

        const first = await page("0")
        const rest = await page("3")

        expect(first.json).toMatchObject({
            nextPageToken: "3",
            changes: [{ fileId: "1Pnote", file: { id: "1Pnote" } }, { fileId: "1Pold" }],
        })
        expect(rest.json).toMatchObject({ newStartPageToken: "4", changes: [{ fileId: "1Aold" }] })
        await sim.close()
    })

    it("tells a drive.file app nothing of files it never made, removed ones too", async () => {
        const { sim, state } = await build("drive.file")
        state.changes.push(...CHANGES)

        const list = await sim.call("GET", "/drive/v3/changes", { headers: AUTH, query: { pageToken: "0" } })

        expect(list.json).toMatchObject({ changes: [{ fileId: "1Aold" }] })
        expect(list.json).not.toHaveProperty("changes.1")
        await sim.close()
    })
})

describe("the Drive change tokens and watch", () => {
    it("refuses a missing or impossible token and page size", async () => {
        const { sim } = await build("drive")
        const bad: ReadonlyArray<Record<string, string>> = [
            {},
            { pageToken: "x" },
            { pageToken: "-1" },
            { pageToken: "1" },
            { pageToken: "0", pageSize: "0" },
            { pageToken: "0", pageSize: "x" },
        ]

        for (const query of bad) {
            const answer = await sim.call("GET", "/drive/v3/changes", { headers: AUTH, query })
            expect([query, answer.status]).toEqual([query, 400])
        }
        await sim.close()
    })

    it("watches the caller's changes from a token, and stops the channel", async () => {
        const { sim, state } = await build("drive")
        const json = { id: "d-1", type: "web_hook", address: sim.webhookUrl }

        const missing = await sim.call("POST", "/drive/v3/changes/watch", { headers: AUTH, json })
        const watched = await sim.call("POST", "/drive/v3/changes/watch", {
            headers: AUTH,
            query: { pageToken: "0" },
            json,
        })
        const resource = state.channels.map((channel) => channel.resource)
        const stopped = await sim.call("POST", "/drive/v3/channels/stop", {
            headers: AUTH,
            json: { id: "d-1", resourceId: state.channels[0]?.resourceId },
        })

        expect([missing.status, watched.status, stopped.status]).toEqual([400, 200, 204])
        expect([resource, state.channels]).toEqual([["changes:p-an"], []])
        await sim.close()
    })
})

describe("the size of a page of changes", () => {
    it("takes at most a thousand, and only a whole number", async () => {
        const { sim, state } = await build("drive.file")
        // a drive.file app is shown none of these, so the answer stays small while the page is still counted
        state.changes.push(
            ...Array.from({ length: 1001 }, () => ({ profileId: "p-an", fileId: "1Pold", at: AT, removed: true })),
        )
        const page = (pageSize: string) =>
            sim.call("GET", "/drive/v3/changes", { headers: AUTH, query: { pageToken: "0", pageSize } })

        const large = await page("5000")
        const fraction = await page("1.5")

        expect(large.json).toMatchObject({ nextPageToken: "1000" })
        expect(fraction.status).toBe(400)
        await sim.close()
    })

    it("tells an app with spreadsheets and drive.file nothing of the person's own sheet", async () => {
        const { sim, state } = await build("drive.file", "spreadsheets")
        state.changes.push({ profileId: "p-an", fileId: "1Pbookings", at: AT, removed: false })

        const list = await sim.call("GET", "/drive/v3/changes", { headers: AUTH, query: { pageToken: "0" } })

        expect(list.json).toMatchObject({ changes: [] })
        await sim.close()
    })
})
