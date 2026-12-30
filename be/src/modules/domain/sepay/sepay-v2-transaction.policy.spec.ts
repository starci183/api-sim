import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { sepaySeed } from "./sepay-seed.policy"
import { sepayV2Transaction, sepayV2Transactions, transactionFault } from "./sepay-v2-transaction.policy"

/** The two accounts of the built-in shop, before their sample transfers. */
const ACCOUNTS: Parameters<typeof sampleOpening>[0] = [
    { id: "1", bank: "Vietcombank", number: "0000111122", holder: "TIEM MAU", connection: "", balance: 5_000_000 },
    { id: "2", bank: "MBBank", number: "0000333344", holder: "TIEM MAU", connection: "", balance: 1_200_000 },
]

const SUBJECT: unique symbol = Symbol("sepay.v2.transaction.policy")

/** The functions under test. */
interface Subject {
    readonly sepayV2Transaction: typeof sepayV2Transaction
    readonly sepayV2Transactions: typeof sepayV2Transactions
    readonly transactionFault: typeof transactionFault
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sepayV2Transaction, sepayV2Transactions, transactionFault } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")
const NONE = new URLSearchParams()
const source = (hasWebhook: boolean) => ({
    state: sepaySeed(NOW, sampleOpening(ACCOUNTS)),
    shopId: "tiem-mau",
    hasWebhook,
})

describe("a transaction of SePay API v2", () => {
    it("says null for the webhook when none is configured, and 0 when none was sent", async () => {
        const subject = await build()
        const first = source(false).state.transactions.at(0)

        expect(first && subject.sepayV2Transaction(source(false), first, NONE).webhook_success).toBeNull()
        expect(first && subject.sepayV2Transaction(source(true), first, NONE).webhook_success).toBe(0)
    })

    it("sorts by amount when asked", async () => {
        const subject = await build()
        const amounts = subject
            .sepayV2Transactions(source(false), new URLSearchParams("amount_in_sort=asc"))
            .map((each) => each.amountIn)

        expect(amounts).toEqual(amounts.toSorted((left, right) => left - right))
    })

    it("refuses a direction that is neither in nor out", async () => {
        const subject = await build()
        expect(subject.transactionFault(new URLSearchParams("transfer_type=up"))).toContain("transfer_type")
    })
})
