import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { Test } from "@nestjs/testing"
import { accountOf, paidOf, totalOf } from "./kiotviet-totals.policy"
import { kiotvietSeed } from "./kiotviet-seed.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.totals.policy")

/** The sums. */
interface Subject {
    readonly accountOf: typeof accountOf
    readonly paidOf: typeof paidOf
    readonly totalOf: typeof totalOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { accountOf, paidOf, totalOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const sample = () => kiotvietSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

describe("the money of the store", () => {
    it("takes the discounts off a total and adds up the receipts", async () => {
        const { paidOf, totalOf } = await build()
        const line = { productId: "1", quantity: 2, price: 100, discount: 10, note: null }

        expect(totalOf({ lines: [line], discount: 5 })).toBe(175)
        expect(paidOf({ payments: [] })).toBe(0)
    })

    it("counts a customer's debt from the invoices that stand", async () => {
        const { accountOf } = await build()
        const store = sample()
        const paid = accountOf(store, "9100001")
        const invoice = store.invoices[0]
        if (invoice) invoice.payments = []

        expect(paid).toEqual({ debt: 0, totalInvoiced: 180_000, totalRevenue: 180_000, totalPoint: 18 })
        expect(accountOf(store, "9100001").debt).toBe(180_000)
        if (invoice) invoice.status = 2
        expect(accountOf(store, "9100001").totalInvoiced).toBe(0)
    })
})
