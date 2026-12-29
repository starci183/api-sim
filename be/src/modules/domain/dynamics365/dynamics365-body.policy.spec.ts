import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed } from "./dynamics365-seed.policy"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"
import { bodyOf } from "./dynamics365-body.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.body.policy")

/** What the testing module hands out. */
interface Subject {
    readonly bodyOf: typeof bodyOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { bodyOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the body of a write", () => {
    it("splits columns from lookups and drops what only the server writes", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const { bodyOf: read } = await build()
        const [account] = state.tables.account
        const raw = Buffer.from(
            JSON.stringify({
                lastname: "Lane",
                "parentcustomerid_account@odata.bind": `accounts(${account?.id ?? ""})`,
            }),
        )

        const body = await read(state, DYNAMICS_TABLES.contact, raw)

        expect(body.columns).toEqual({ lastname: "Lane" })
        expect(Object.values(body.lookups)).toEqual([{ table: "account", id: account?.id }])
    })

    it("refuses a text that is no object", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const { bodyOf: read } = await build()

        await expect(read(state, DYNAMICS_TABLES.contact, Buffer.from("[1]"))).rejects.toMatchObject({
            params: { status: 400 },
        })
    })
})
