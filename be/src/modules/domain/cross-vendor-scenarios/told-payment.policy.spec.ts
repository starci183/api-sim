import { Test } from "@nestjs/testing"
import { toldPayment } from "./told-payment.policy"

const SUBJECT: unique symbol = Symbol("told.payment.policy")
const OTHERWISE = { amount: 350_000, content: "DH1042" }

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: toldPayment }],
    }).compile()
    return moduleRef.get<typeof toldPayment>(SUBJECT)
}

describe("toldPayment", () => {
    it.each([
        ["Order SO2071: 1 shirt 350.000, delivery 30.000, total 380.000.", { amount: 380_000, content: "SO2071" }],
        ["1,250,000 VND, note INV88", { amount: 1_250_000, content: "INV88" }],
        ["420k, note DH77. Call 0901.234.567", { amount: 420_000, content: "DH77" }],
        ["Thank you!", OTHERWISE],
        ["", OTHERWISE],
    ])("reads %j", async (words, expected) => {
        const read = await build()

        expect(read(words, OTHERWISE)).toEqual(expected)
    })
})
