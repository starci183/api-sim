import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { misaSeed } from "./misa-seed.policy"

const SUBJECT: unique symbol = Symbol("misa.seed.policy")

/** The functions under test. */
interface Subject {
    readonly misaSeed: typeof misaSeed
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { misaSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")

describe("the books a shop starts with", () => {
    it("holds parties, items and debts that name each other, and no app", async () => {
        const subject = await build()
        const state = subject.misaSeed(NOW, sampleOpening())
        const ids = new Set(state.objects.map((object) => object.id))

        expect(state.debts.every((debt) => ids.has(debt.accountObjectId))).toBe(true)
        expect(state.items.map((item) => item.data.inventory_item_code)).toEqual(["LY01", "KT01", "GQ01"])
        expect(state.requests).toEqual([])
        expect(state.tokens).toEqual([])
    })

    it("gives the same ids again after a reset", async () => {
        const subject = await build()
        expect(subject.misaSeed(NOW, sampleOpening())).toEqual(subject.misaSeed(NOW, sampleOpening()))
    })
})
