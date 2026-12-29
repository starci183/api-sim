import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { sepaySeed } from "./sepay-seed.policy"

/** The two accounts of the built-in shop, before their sample transfers. */
const ACCOUNTS: Parameters<typeof sampleOpening>[0] = [
    { id: "1", bank: "Vietcombank", number: "0000111122", holder: "TIEM MAU", connection: "", balance: 5_000_000 },
    { id: "2", bank: "MBBank", number: "0000333344", holder: "TIEM MAU", connection: "", balance: 1_200_000 },
]

const SUBJECT: unique symbol = Symbol("sepay.seed.policy")

/** The functions under test. */
interface Subject {
    readonly sepaySeed: typeof sepaySeed
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sepaySeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the SePay sample data", () => {
    it("keeps each balance equal to the last accumulated amount, newest first", async () => {
        const subject = await build()
        const state = subject.sepaySeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening(ACCOUNTS))

        expect(state.accounts.map((account) => account.balance)).toEqual([5_470_000, 1_000_000])
        expect(state.transactions.map((row) => row.accumulated)).toEqual([5_470_000, 1_000_000, 5_350_000])
        expect(state.accounts.map(({ id, subAccount }) => [id, subAccount])).toEqual([
            ["1", null],
            ["2", "VQRTIEMMAU"],
        ])
        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
    })
})
