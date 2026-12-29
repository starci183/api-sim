import { Test } from "@nestjs/testing"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"
import { queryOptionsOf, preferencesOf, topOf, countOf, selectOf } from "./dynamics365-options.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.options.policy")

/** What the testing module hands out. */
interface Subject {
    readonly queryOptionsOf: typeof queryOptionsOf
    readonly preferencesOf: typeof preferencesOf
    readonly topOf: typeof topOf
    readonly countOf: typeof countOf
    readonly selectOf: typeof selectOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { queryOptionsOf, preferencesOf, topOf, countOf, selectOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the query options of Dynamics 365", () => {
    it("reads the options it knows", async () => {
        const subject = await build()

        expect(subject.topOf("3")).toBe(3)
        expect(subject.countOf("true")).toBe(true)
        expect(subject.selectOf(DYNAMICS_TABLES.account, "name")).toEqual(["name"])
        expect(subject.preferencesOf("odata.maxpagesize=2, odata.track-changes")).toMatchObject({
            pageSize: 2,
            trackChanges: true,
        })
    })

    it("refuses what Dataverse refuses with 400 and what it lacks with 501", async () => {
        const subject = await build()

        const read = (query: string) =>
            Promise.resolve(query).then((text) => subject.queryOptionsOf(new URLSearchParams(text)))

        await expect(read("$skip=1")).rejects.toMatchObject({ params: { status: 400 } })
        await expect(read("$apply=x")).rejects.toMatchObject({ params: { status: 501 } })
    })
})
