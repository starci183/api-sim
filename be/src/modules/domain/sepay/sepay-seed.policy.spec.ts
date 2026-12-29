import { Test } from "@nestjs/testing"
import { sepaySeed } from "./sepay-seed.policy"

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
        const state = subject.sepaySeed(new Date("2026-01-15T03:00:00.000Z"))

        expect(state.accounts.map((account) => account.balance)).toEqual([5_470_000, 1_000_000])
        expect(state.transactions.map((row) => row.accumulated)).toEqual([5_470_000, 1_000_000, 5_350_000])
        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
    })
})
