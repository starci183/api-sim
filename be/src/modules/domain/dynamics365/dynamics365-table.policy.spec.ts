import { Test } from "@nestjs/testing"
import { tableOfSet, lookupOf, isColumnLeftOut } from "./dynamics365-table.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.table.policy")

/** What the testing module hands out. */
interface Subject {
    readonly tableOfSet: typeof tableOfSet
    readonly lookupOf: typeof lookupOf
    readonly isColumnLeftOut: typeof isColumnLeftOut
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { tableOfSet, lookupOf, isColumnLeftOut } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the tables of Dynamics 365", () => {
    it("knows its four entity sets and no other", async () => {
        const subject = await build()

        expect(["leads", "contacts", "accounts", "opportunities"].map((set) => subject.tableOfSet(set)?.name)).toEqual([
            "lead",
            "contact",
            "account",
            "opportunity",
        ])
        expect(subject.tableOfSet("invoices")).toBeNull()
        expect(subject.isColumnLeftOut("name")).toBe(false)
    })
})
