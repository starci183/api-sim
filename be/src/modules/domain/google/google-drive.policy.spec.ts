import { googleGrant, googleToken } from "@tests/fixtures/builders/google.builder"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_DRIVE_ROUTES } from "./google-drive.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"
import { googleRefused } from "./google-input.policy"

const SUBJECT: unique symbol = Symbol("google.drive.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async (...scopes: ReadonlyArray<string>) => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push(googleGrant({ scopes: scopes.map((name) => `https://www.googleapis.com/auth/${name}`) }))
    state.tokens.push(googleToken())
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_DRIVE_ROUTES, seed: () => state }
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

/** Stops a test whose sample data is not what it expects. */
const fail = (): never => {
    throw googleRefused("the sample data has no such item")
}

const FILES = "/drive/v3/files"
const SHEET_TYPE = "application/vnd.google-apps.spreadsheet"

/** A multipart upload of this metadata and text. */
const multipart = (metadata: object, text: string) => ({
    headers: { ...AUTH, "content-type": "multipart/related; boundary=edge" },
    query: { uploadType: "multipart" },
    body: [
        "--edge",
        "Content-Type: application/json",
        "",
        JSON.stringify(metadata),
        "--edge",
        "Content-Type: text/plain",
        "",
        text,
        "--edge--",
    ].join("\r\n"),
})

afterEach(stopSimulations)

describe("the Drive files", () => {
    it("asks `about` for its fields and counts the bytes of the person", async () => {
        const { sim, state } = await build("drive")
        const used = Buffer.from(state.files[1]?.content ?? "", "base64").length

        const without = await sim.call("GET", "/drive/v3/about", { headers: AUTH })
        const about = await sim.call("GET", "/drive/v3/about", { headers: AUTH, query: { fields: "*" } })

        expect(without.status).toBe(400)
        expect(about.json).toMatchObject({
            user: { emailAddress: "an@example.test" },
            storageQuota: { usage: String(used) },
        })
        await sim.close()
    })

    it("lists by query and order, a page at a time, with every field only when asked", async () => {
        const { sim } = await build("drive")
        const list = (query: Record<string, string>) => sim.call("GET", FILES, { headers: AUTH, query })

        const first = await list({ q: "'1Pfolder' in parents", orderBy: "name desc", pageSize: "1" })
        const rest = await list({ q: "'1Pfolder' in parents", orderBy: "name desc", pageToken: "1" })
        const full = await list({ q: "'root' in parents", fields: "files" })

        expect(first.json).toMatchObject({ nextPageToken: "1", files: [{ id: "1Pbookings" }] })
        expect(at(first.json, "files", 0, "createdTime")).toBeUndefined()
        expect(rest.json).toMatchObject({ files: [{ id: "1Pnote" }] })
        expect(at(rest.json, "nextPageToken")).toBeUndefined()
        expect(full.json).toMatchObject({ files: [{ id: "1Pfolder", createdTime: "2026-01-15T03:00:00.000Z" }] })
        for (const query of [{ q: "name ~ 'x'" }, { pageSize: "0" }, { pageSize: "x" }, { pageToken: "-1" }])
            expect((await list(query)).status).toBe(400)
        await sim.close()
    })

    it("shows a drive.file app only the files it made", async () => {
        const { sim } = await build("drive.file")

        const made = await sim.call("POST", FILES, { headers: AUTH, json: { name: "mine" } })
        const list = await sim.call("GET", FILES, { headers: AUTH })
        const seeded = await sim.call("GET", `${FILES}/1Pnote`, { headers: AUTH })

        expect(at(list.json, "files")).toEqual([
            { kind: "drive#file", id: at(made.json, "id"), name: "mine", mimeType: "application/octet-stream" },
        ])
        expect(seeded.status).toBe(404)
        await sim.close()
    })
})

describe("the Drive folders", () => {
    it("creates in a folder of the caller or in `root`, never in one that is not theirs", async () => {
        const { sim, state } = await build("drive")
        state.files.push({ ...(state.files[0] ?? fail()), id: "1Pbinh", profileId: "p-binh" })
        const create = (parents: ReadonlyArray<string>) =>
            sim.call("POST", FILES, { headers: AUTH, json: { name: "n", parents } })

        const inside = await create(["1Pfolder"])
        const top = await create(["root"])
        const unknown = await create(["nothing"])
        const theirs = await create(["1Pbinh"])
        const wrong = await sim.call("POST", FILES, { headers: AUTH, json: { name: 1 } })

        expect(inside.json).toMatchObject({ parents: ["1Pfolder"] })
        expect(top.json).not.toHaveProperty("parents")
        expect([unknown.status, theirs.status, wrong.status]).toEqual([404, 404, 400])
        await sim.close()
    })
})

describe("the Drive bytes", () => {
    it("takes media and multipart uploads, and refuses any other", async () => {
        const { sim } = await build("drive")
        const upload = "/upload/drive/v3/files"

        const media = await sim.call("POST", upload, {
            headers: { ...AUTH, "content-type": "text/csv" },
            query: { uploadType: "media" },
            body: "a,b",
        })
        const parts = await sim.call("POST", upload, multipart({ name: "note.txt" }, "hello"))
        const sheet = await sim.call("POST", upload, multipart({ name: "s", mimeType: SHEET_TYPE }, "x"))
        const resumable = await sim.call("POST", upload, { headers: AUTH, query: { uploadType: "resumable" } })
        const broken = await sim.call("POST", upload, {
            headers: AUTH,
            query: { uploadType: "multipart" },
            body: "x",
        })

        expect(media.json).toMatchObject({ name: "Untitled", mimeType: "text/csv", size: "3" })
        expect(parts.json).toMatchObject({ name: "note.txt", mimeType: "text/plain", size: "5" })
        expect(at(sheet.json, "size")).toBeUndefined()
        expect([resumable.status, broken.status]).toEqual([400, 400])
        await sim.close()
    })

    it("types a media upload without a content type as bytes", async () => {
        const { sim } = await build("drive")

        const untyped = await sim.call("POST", "/upload/drive/v3/files", {
            headers: AUTH,
            query: { uploadType: "media" },
            body: "a",
        })

        expect(untyped.json).toMatchObject({ mimeType: "application/octet-stream", size: "1" })
        await sim.close()
    })
})

describe("the Drive downloads and exports", () => {
    it("replaces the bytes of a binary file only", async () => {
        const { sim } = await build("drive")
        const replace = (id: string, query: Record<string, string>) =>
            sim.call("PATCH", `/upload/drive/v3/files/${id}`, { headers: AUTH, query, body: "new" })

        const media = await replace("1Pnote", { uploadType: "media" })
        const renamed = await sim.call("PATCH", "/upload/drive/v3/files/1Pnote", multipart({ name: "b.txt" }, "more"))
        const sheet = await replace("1Pbookings", { uploadType: "media" })
        const none = await replace("1Pnote", {})
        const missing = await replace("nothing", { uploadType: "media" })

        expect(media.json).toMatchObject({ size: "3" })
        expect(renamed.json).toMatchObject({ name: "b.txt", size: "4" })
        expect([sheet.status, none.status, missing.status]).toEqual([400, 400, 404])
        await sim.close()
    })

    it("downloads bytes, but not with a metadata scope and not of a Docs file", async () => {
        const full = await build("drive.readonly")
        const metadata = await build("drive.metadata.readonly")
        const download = { headers: AUTH, query: { alt: "media" } }

        const bytes = await full.sim.call("GET", `${FILES}/1Pnote`, download)
        const sheet = await full.sim.call("GET", `${FILES}/1Pbookings`, download)
        const missing = await full.sim.call("GET", `${FILES}/nothing`, download)
        const refused = await metadata.sim.call("GET", `${FILES}/1Pnote`, download)
        const fields = await metadata.sim.call("GET", `${FILES}/1Pnote`, { headers: AUTH })

        expect(bytes.text).toBe(GOOGLE_MESSAGES.vi["seed.noteText"])
        expect([sheet.status, at(sheet.json, "error", "errors", 0, "reason")]).toEqual([403, "fileNotDownloadable"])
        expect([missing.status, refused.status, fields.status]).toEqual([404, 403, 200])
        await full.sim.close()
        await metadata.sim.close()
    })

    it("exports a spreadsheet as delimited text and nothing else", async () => {
        const { sim } = await build("drive")
        const exported = (id: string, mimeType: string) =>
            sim.call("GET", `${FILES}/${id}/export`, { headers: AUTH, query: { mimeType } })

        const csv = await exported("1Pbookings", "text/csv")
        const tsv = await exported("1Pbookings", "text/tab-separated-values")
        const pdf = await exported("1Pbookings", "application/pdf")
        const binary = await exported("1Pnote", "text/csv")

        expect([csv.headers["content-type"], csv.text.split("\r\n")[0]?.split(",")]).toEqual([
            "text/csv",
            ["seed.headDate", "seed.headCustomer", "seed.headService"].map((key) => GOOGLE_MESSAGES.vi[key]),
        ])
        expect(tsv.text.split("\r\n")[0]?.split("\t")).toHaveLength(3)
        expect([pdf.status, binary.status]).toEqual([400, 403])
        await sim.close()
    })
})

describe("the Drive changes of a file", () => {
    it("renames, bins and moves a file, never into a folder that is not there", async () => {
        const { sim, state } = await build("drive")
        const patch = (query: Record<string, string>, json: object = {}) =>
            sim.call("PATCH", `${FILES}/1Pnote`, { headers: AUTH, query, json })

        const renamed = await patch({}, { name: "r.txt", trashed: true })
        const unknown = await patch({ addParents: "nothing" })
        const kept = await patch({ removeParents: "other" })
        const top = await patch({ removeParents: "1Pfolder" })
        const back = await patch({ addParents: "1Pfolder" })
        const root = await patch({ addParents: "root" })

        expect(renamed.json).toMatchObject({ name: "r.txt", trashed: true })
        expect([unknown.status, kept.status]).toEqual([404, 200])
        expect(at(kept.json, "parents")).toEqual(["1Pfolder"])
        expect(at(top.json, "parents")).toBeUndefined()
        expect(at(back.json, "parents")).toEqual(["1Pfolder"])
        expect(at(root.json, "parents")).toBeUndefined()
        expect(state.changes).toHaveLength(5)
        await sim.close()
    })

    it("deletes a file for good", async () => {
        const { sim, state } = await build("drive")

        const removed = await sim.call("DELETE", `${FILES}/1Pnote`, { headers: AUTH })
        const gone = await sim.call("GET", `${FILES}/1Pnote`, { headers: AUTH })

        expect([removed.status, gone.status]).toEqual([204, 404])
        expect(state.changes).toMatchObject([{ fileId: "1Pnote", removed: true }])
        await sim.close()
    })
})

describe("the Drive scopes", () => {
    it("gives spreadsheets beside drive.file no file the app did not make", async () => {
        const { sim } = await build("drive.file", "spreadsheets")

        const list = await sim.call("GET", FILES, { headers: AUTH })
        const read = await sim.call("GET", `${FILES}/1Pbookings`, { headers: AUTH })
        const removed = await sim.call("DELETE", `${FILES}/1Pnote`, { headers: AUTH })

        expect(list.json).toMatchObject({ files: [] })
        expect([read.status, removed.status]).toEqual([404, 404])
        await sim.close()
    })

    it("lets drive.readonly beside drive.file read a file but neither change it nor fill its folder", async () => {
        const { sim, state } = await build("drive.readonly", "drive.file")

        const read = await sim.call("GET", `${FILES}/1Pnote`, { headers: AUTH })
        const renamed = await sim.call("PATCH", `${FILES}/1Pnote`, { headers: AUTH, json: { name: "x" } })
        const inside = await sim.call("POST", FILES, { headers: AUTH, json: { parents: ["1Pfolder"] } })

        expect([read.status, renamed.status, inside.status]).toEqual([200, 404, 404])
        expect(state.files).toHaveLength(3)
        await sim.close()
    })

    it("keeps the bytes from a metadata scope that stands beside drive.file", async () => {
        const { sim } = await build("drive.metadata", "drive.file")

        const bytes = await sim.call("GET", `${FILES}/1Pnote`, { headers: AUTH, query: { alt: "media" } })

        expect([bytes.status, at(bytes.json, "error", "errors", 0, "reason")]).toEqual([
            403,
            "insufficientFilePermissions",
        ])
        await sim.close()
    })

    it("deletes a folder with what lies in it", async () => {
        const { sim, state } = await build("drive")

        const removed = await sim.call("DELETE", `${FILES}/1Pfolder`, { headers: AUTH })

        expect(removed.status).toBe(204)
        expect([state.files, state.spreadsheets]).toEqual([[], []])
        expect(state.changes.map((change) => change.removed)).toEqual([true, true, true])
        await sim.close()
    })
})
