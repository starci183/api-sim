import { Test } from "@nestjs/testing"
import type { DynamicsRow } from "./dynamics365.contracts"
import { Dynamics365Error } from "./errors/dynamics365.error"
import { filterOf } from "./dynamics365-filter.policy"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"

const row = (name: string, columns: DynamicsRow["columns"], account?: string): DynamicsRow => ({
    title: name,
    id: `00000000-0000-4000-a000-00000000000${name}`,
    version: 1,
    createdon: `2026-01-0${name}T03:00:00Z`,
    modifiedon: `2026-01-0${name}T03:00:00Z`,
    statecode: 0,
    statuscode: 1,
    ownerid: "00000000-0000-4000-a000-0000000000ff",
    columns,
    lookups: account ? { parentcustomerid: { table: "account", id: account } } : {},
})

const ACCOUNT = "00000000-0000-4000-a000-0000000000aa"
const ROWS = [
    row("1", { firstname: "Thu Ha", lastname: "Lane", jobtitle: "O'Brien" }, ACCOUNT),
    row("2", { firstname: "Hoai Nam", lastname: "Tran" }),
]

const SUBJECT: unique symbol = Symbol("dynamics365.filter.policy")

/** What the testing module hands out. */
interface Subject {
    readonly filterOf: typeof filterOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { filterOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const found = (filter: string): Array<string> =>
    ROWS.filter(filterOf(DYNAMICS_TABLES.contact, filter)).map(({ title }) => title)

/** The status and message a refused filter answers with. */
const refused = (filter: string): [unknown, string] => {
    try {
        found(filter)
    } catch (error) {
        if (error instanceof Dynamics365Error) return [error.params.status, String(error.params.message)]
        throw error
    }
    return [200, ""]
}

describe("the $filter", () => {
    it("is the function the vendor reads a query with", async () => {
        expect((await build()).filterOf).toBe(filterOf)
    })

    it("compares without regard to case, with and, or, not and parentheses", () => {
        expect(found("lastname eq 'lane'")).toEqual(["1"])
        expect(found("lastname ne 'Lane'")).toEqual(["2"])
        expect(found("contains(firstname,'HA') or startswith(lastname,'tr')")).toEqual(["1", "2"])
        expect(found("not contains(firstname,'Ha') and endswith(lastname,'an')")).toEqual(["2"])
        expect(found("(lastname eq 'Lane' or lastname eq 'Tran') and createdon gt 2026-01-01T12:00:00Z")).toEqual(["2"])
        expect(found("jobtitle eq 'O''Brien'")).toEqual(["1"])
    })

    it("compares lookups by GUID and finds the records without one", () => {
        expect(found(`_parentcustomerid_value eq ${ACCOUNT.toUpperCase()}`)).toEqual(["1"])
        expect(found("_parentcustomerid_value eq null")).toEqual(["2"])
        expect(found("jobtitle ne null and statecode eq 0")).toEqual(["1"])
    })

    it.each([
        ["Microsoft.Dynamics.CRM.Today(PropertyName='createdon')"],
        ["contact_tasks/any(t:t/subject eq 'x')"],
        ["parentcustomerid_account/name eq 'x'"],
        ["firstname eq lastname"],
        ["lastname eq @p1"],
        ["contains(lastname,'a%b')"],
        ["_createdby_value eq null"],
        ["createdon gt 2026-01-01"],
        ["'Lane' eq lastname"],
        ["contains(lastname,'a') eq true"],
    ])("answers 501 for what only the real Dataverse does: %s", (filter) => {
        const [status, message] = refused(filter)

        expect(status).toBe(501)
        expect(message).toContain("api-sim does not simulate:")
    })

    it.each([
        ["nosuchcolumn eq 1"],
        ["lastname eq Lane"],
        ["lastname eq 1"],
        ["statecode eq '0'"],
        ["statecode add 1 eq 1"],
        ["tolower(lastname) eq 'lane'"],
        ["startswith(lastname,'%a')"],
        ["endswith(lastname,'a%')"],
        ["(lastname eq 'x'"],
        ["lastname eq 'x"],
        ["lastname eq 'x' lastname"],
        ["lastname gt null"],
    ])("answers 400 for what Dataverse refuses: %s", (filter) => {
        expect(refused(filter)[0]).toBe(400)
    })

    it("refuses more than five hundred conditions", () => {
        const many = Array.from({ length: 501 }, () => "statecode eq 0").join(" or ")

        expect(refused(many)).toEqual([400, "The query has more than 500 conditions."])
    })
})
