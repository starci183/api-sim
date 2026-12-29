import { Test } from "@nestjs/testing"
import type { GoogleFile } from "./google.contracts"
import { driveQuery } from "./google-query.policy"

const SUBJECT: unique symbol = Symbol("google.query.policy")

/** The functions under test. */
interface Subject {
    readonly driveQuery: typeof driveQuery
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { driveQuery } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const fileOf = (id: string, over: Partial<GoogleFile>): GoogleFile => ({
    id,
    profileId: "p-an",
    name: id,
    mimeType: "text/plain",
    parentId: null,
    content: null,
    created: "2026-01-01T00:00:00.000Z",
    modified: "2026-01-01T00:00:00.000Z",
    trashed: false,
    lastActor: "app",
    ...over,
})

const FILES = [
    fileOf("folder", { mimeType: "application/vnd.google-apps.folder" }),
    fileOf("plan", { name: "Plan.txt", parentId: "folder", content: Buffer.from("Budget").toString("base64") }),
    fileOf("quote", { name: "it's", trashed: true, modified: "2026-01-03T00:00:00.000Z" }),
]

/** The ids of the sample files a query keeps. */
const matching = (match: ((file: GoogleFile) => boolean) | null): Array<string> =>
    FILES.filter((file) => match?.(file)).map((file) => file.id)

describe("the Drive q", () => {
    it("matches names, types and full text, `contains` regardless of case", async () => {
        const subject = await build()
        expect(matching(subject.driveQuery("name = 'Plan.txt'"))).toEqual(["plan"])
        expect(matching(subject.driveQuery("name != 'Plan.txt'"))).toEqual(["folder", "quote"])
        expect(matching(subject.driveQuery("name contains 'PLAN'"))).toEqual(["plan"])
        expect(matching(subject.driveQuery("mimeType != 'text/plain'"))).toEqual(["folder"])
        expect(matching(subject.driveQuery("fullText contains 'budget'"))).toEqual(["plan"])
        expect(matching(subject.driveQuery("name = 'it\\'s'"))).toEqual(["quote"])
    })

    it("matches times, the bin, the parent and `root`, joined by `and`", async () => {
        const subject = await build()
        expect(matching(subject.driveQuery("modifiedTime > '2026-01-02T00:00:00Z'"))).toEqual(["quote"])
        expect(matching(subject.driveQuery("createdTime <= '2026-01-01T00:00:00Z'"))).toEqual([
            "folder",
            "plan",
            "quote",
        ])
        expect(matching(subject.driveQuery("trashed = true"))).toEqual(["quote"])
        expect(matching(subject.driveQuery("trashed != true"))).toEqual(["folder", "plan"])
        expect(matching(subject.driveQuery("'folder' in parents and trashed = false"))).toEqual(["plan"])
        expect(matching(subject.driveQuery("'root' in parents"))).toEqual(["folder", "quote"])
        expect(matching(subject.driveQuery(""))).toEqual(["folder", "plan", "quote"])
    })

    it("answers null for what Drive would refuse", async () => {
        const subject = await build()
        const bad = [
            "name ~ 'x'",
            "name > 'x'",
            "fullText = 'x'",
            "owner = 'x'",
            "name = x",
            "name =",
            "name = 'a' or name = 'b'",
            "not trashed = true",
            "name = 'a' and",
            "name = 'a' trashed = true",
            "trashed > true",
            "modifiedTime > 'soon'",
            "modifiedTime contains '2026'",
            "'folder' in owners",
            "'folder' = parents",
            "(trashed = true)",
        ]
        expect(bad.filter((query) => subject.driveQuery(query) !== null)).toEqual([])
    })
})
