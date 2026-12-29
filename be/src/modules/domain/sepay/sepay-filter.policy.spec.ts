import { Test } from "@nestjs/testing"
import { countedAccounts, listedTransactions } from "./sepay-filter.policy"
import { sepaySeed } from "./sepay-seed.policy"

const state = sepaySeed(new Date("2026-01-15T03:00:00.000Z"))

const SUBJECT: unique symbol = Symbol("sepay.filter.policy")

/** The functions under test. */
interface Subject {
    readonly countedAccounts: typeof countedAccounts
    readonly listedTransactions: typeof listedTransactions
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { countedAccounts, listedTransactions } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the SePay filters", () => {
    it("filters transactions by every parameter, since_id inclusive", async () => {
        const subject = await build()
        const ids = (query: string) =>
            subject.listedTransactions(state, new URLSearchParams(query)).map((row) => row.id)
        expect(ids("")).toEqual([1003, 1002, 1001])
        expect(ids("since_id=1002")).toEqual([1003, 1002])
        expect(ids("account_number=0000333344")).toEqual([1002])
        expect(ids("reference_number=SIM0000000001")).toEqual([1001])
        expect(ids("amount_in=120000")).toEqual([1003])
        expect(ids("amount_out=200000.00")).toEqual([1002])
        expect(ids("transaction_date_min=2026-01-14")).toEqual([1003, 1002])
        expect(ids("transaction_date_max=2026-01-14")).toEqual([1002, 1001])
        expect(ids("transaction_date_min=2026-01-15 09:00:00")).toEqual([1003])
        expect(ids("limit=2")).toEqual([1003, 1002])
        expect(ids("limit=999999")).toHaveLength(3)
    })

    it("filters accounts by every parameter", async () => {
        const subject = await build()
        const accounts = (query: string) =>
            subject.countedAccounts(state, new URLSearchParams(query)).map((account) => account.id)
        expect(accounts("short_name=mbbank")).toEqual(["2"])
        expect(accounts("since_id=2")).toEqual(["2"])
        expect(accounts("accumulated_min=2000000")).toEqual(["1"])
        expect(accounts("accumulated_max=2000000")).toEqual(["2"])
        expect(accounts("last_transaction_date_min=2026-01-15")).toEqual(["1"])
        expect(accounts("last_transaction_date_max=2026-01-14")).toEqual(["2"])
    })
})
