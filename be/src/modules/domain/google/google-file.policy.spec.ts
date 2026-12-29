import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { GOOGLE_SCOPES } from "./google.templates"
import { googleSeed } from "./google-seed.policy"
import { addFile, fileResource, reaches, recordChange, removeFile, touchFile } from "./google-file.policy"
import { googleRefused } from "./google-input.policy"

const SUBJECT: unique symbol = Symbol("google.file.policy")

/** The functions under test. */
interface Subject {
    readonly addFile: typeof addFile
    readonly fileResource: typeof fileResource
    readonly reaches: typeof reaches
    readonly recordChange: typeof recordChange
    readonly removeFile: typeof removeFile
    readonly touchFile: typeof touchFile
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { addFile, fileResource, reaches, recordChange, removeFile, touchFile } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const API = "https://www.googleapis.com/auth/"
const SHEET = "application/vnd.google-apps.spreadsheet"

/** Stops a test whose sample data is not what it expects. */
const fail = (): never => {
    throw googleRefused("the sample data has no such item")
}

const contextOf = () => {
    const context = mock<SimulationContext<GoogleState>>({ state: googleSeed(new Date(NOW)) })
    context.now.mockReturnValue(new Date(NOW))
    context.randomHex.mockReturnValue("f00d")
    return context
}

describe("the Drive files", () => {
    it("reaches every file with a scope the call accepts, only the app's own with drive.file", async () => {
        const subject = await build()
        const scoped = (scope: string, accepted = GOOGLE_SCOPES.driveRead) =>
            ["1Aapp", "1Pperson"].map((id) => subject.reaches([`${API}${scope}`], accepted, { id }))

        expect(["drive", "drive.readonly", "drive.metadata", "drive.metadata.readonly"].map((s) => scoped(s))).toEqual(
            Array.from({ length: 4 }, () => [true, true]),
        )
        expect(scoped("drive.file")).toEqual([true, false])
        expect([scoped("spreadsheets"), scoped("spreadsheets.readonly"), scoped("calendar")]).toEqual([
            [false, false],
            [false, false],
            [false, false],
        ])
        expect(scoped("spreadsheets", GOOGLE_SCOPES.sheetsRead)).toEqual([true, true])
        expect(subject.reaches([], GOOGLE_SCOPES.driveRead, { id: "1Aapp" })).toBe(false)
    })

    it("does not let a read scope widen what drive.file may write", async () => {
        const subject = await build()
        const held = [`${API}drive.file`, `${API}drive.readonly`]

        expect(subject.reaches(held, GOOGLE_SCOPES.driveRead, { id: "1Pperson" })).toBe(true)
        expect(subject.reaches(held, GOOGLE_SCOPES.driveWrite, { id: "1Pperson" })).toBe(false)
    })

    it("removes what lies in a folder with it, a change each, even when folders form a loop", async () => {
        const subject = await build()
        const context = contextOf()
        const [folder, note] = context.state.files
        const inner = { ...(folder ?? fail()), id: "1Pinner", parentId: "1Pfolder" }
        const deep = { ...(note ?? fail()), id: "1Pdeep", parentId: "1Pinner" }
        const theirs = { ...(note ?? fail()), id: "1Pbinh", profileId: "p-binh" }
        context.state.files.push(inner, deep, theirs)
        const top = { ...(folder ?? fail()), parentId: "1Pinner" }
        context.state.files[0] = top

        subject.removeFile(context, top)

        expect(context.state.files.map((file) => file.id)).toEqual(["1Pbinh"])
        expect(context.state.spreadsheets).toEqual([])
        expect(context.state.changes.map((change) => [change.fileId, change.removed])).toEqual([
            ["1Pdeep", true],
            ["1Pinner", true],
            ["1Pbookings", true],
            ["1Pnote", true],
            ["1Pfolder", true],
        ])
    })
})

describe("the life of a Drive file", () => {
    it("adds a file, marks who made it in its id and gives a spreadsheet one tab", async () => {
        const subject = await build()
        const context = contextOf()
        const draft = { profileId: "p-an", name: "s", mimeType: SHEET, parentId: null, content: null }

        const sheet = subject.addFile(context, draft, "app")
        const note = subject.addFile(
            context,
            { ...draft, mimeType: "text/plain", content: Buffer.from("hi") },
            "person",
        )

        expect([sheet.file.id, note.file.id]).toEqual(["1Af00d", "1Pf00d"])
        expect(note.file).toMatchObject({ content: "aGk=", created: NOW, trashed: false, lastActor: "person" })
        expect(context.state.spreadsheets.at(-1)).toEqual({
            id: "1Af00d",
            tabs: [{ title: "Sheet1", rows: [], appRows: [] }],
        })
        expect(context.state.spreadsheets).toHaveLength(2)
        expect(context.state.changes.map((change) => [change.fileId, change.removed])).toEqual([
            ["1Af00d", false],
            ["1Pf00d", false],
        ])
    })

    it("records a change and tells the watchers when a file is touched or removed", async () => {
        const subject = await build()
        const context = contextOf()
        const file = context.state.files.find((candidate) => candidate.id === "1Pbookings") ?? fail()
        context.now.mockReturnValue(new Date("2026-01-15T05:00:00.000Z"))

        subject.touchFile(context, file, "app")
        subject.removeFile(context, file)

        expect([file.modified, file.lastActor]).toEqual(["2026-01-15T05:00:00.000Z", "app"])
        expect(context.state.files.map((other) => other.id)).toEqual(["1Pfolder", "1Pnote"])
        expect(context.state.spreadsheets).toEqual([])
        expect(context.state.changes).toEqual([
            { profileId: "p-an", fileId: "1Pbookings", at: "2026-01-15T05:00:00.000Z", removed: false },
            { profileId: "p-an", fileId: "1Pbookings", at: "2026-01-15T05:00:00.000Z", removed: true },
        ])
        expect(subject.recordChange(context, { id: "x", profileId: "p-binh" })).toEqual([])
    })

    it("shows the parent only below a folder, and the size only of a binary file", async () => {
        const subject = await build()
        const [folder, note] = contextOf().state.files

        expect(subject.fileResource(folder ?? fail())).not.toHaveProperty("parents")
        expect(subject.fileResource(folder ?? fail())).not.toHaveProperty("size")
        expect(subject.fileResource(note ?? fail())).toMatchObject({
            kind: "drive#file",
            parents: ["1Pfolder"],
            size: String(Buffer.from(note?.content ?? "", "base64").length),
            webViewLink: "https://drive.google.com/file/d/1Pnote/view",
        })
    })
})
