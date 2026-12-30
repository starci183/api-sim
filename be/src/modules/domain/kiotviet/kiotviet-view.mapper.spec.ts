import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { Test } from "@nestjs/testing"
import { customerView, orderView, productView } from "./kiotviet-view.mapper"
import { kiotvietSeed } from "./kiotviet-seed.policy"
import { kiotvietWords } from "./kiotviet-words.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.view.mapper")

/** The views. */
interface Subject {
    readonly customerView: typeof customerView
    readonly orderView: typeof orderView
    readonly productView: typeof productView
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { customerView, orderView, productView } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const store = () => kiotvietSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

describe("the records as the API shows them", () => {
    it("shows the totals of a customer only when asked", async () => {
        const { customerView } = await build()
        const state = store()
        const [full] = state.customers.map((customer) => customerView(state, customer, true))
        const [short] = state.customers.map((customer) => customerView(state, customer, false))

        expect(full).toMatchObject({ id: 9100001, totalInvoiced: 180_000, debt: 0 })
        expect(short).not.toHaveProperty("totalInvoiced")
    })

    it("shows numbers for ids and the stock of each branch", async () => {
        const { orderView, productView } = await build()
        const state = store()
        const [order] = state.orders.map((each) => orderView(state, each))
        const [product] = state.products.map((each) => productView(state, each))

        expect(order).toMatchObject({ id: 6500001, branchId: 41001, statusValue: kiotvietWords("status.orderDraft") })
        expect(product).toMatchObject({ id: 5200001, inventories: [{ onHand: 34 }] })
    })
})
