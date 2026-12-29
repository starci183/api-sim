import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed } from "./dynamics365-seed.policy"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"
import { recordOf, etagOf, referenceName } from "./dynamics365-record.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.record.policy")

/** What the testing module hands out. */
interface Subject {
    readonly recordOf: typeof recordOf
    readonly etagOf: typeof etagOf
    readonly referenceName: typeof referenceName
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { recordOf, etagOf, referenceName } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("a record as the Web API writes it", () => {
    it("carries the etag, the columns asked for and the key", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const subject = await build()
        const preferences = { pageSize: null, annotations: "", trackChanges: false, representation: false }
        const shape = { table: DYNAMICS_TABLES.account, select: ["name"], expand: [], preferences }
        const rows = state.tables.account.slice(0, 1)

        const records = rows.map((row) => subject.recordOf(state, shape, row))

        expect(records).toEqual(
            rows.map((row) => ({
                "@odata.etag": subject.etagOf(row.version),
                name: row.columns.name,
                accountid: row.id,
            })),
        )
        expect(subject.referenceName(state, "account", "nothing")).toBeNull()
    })
})
