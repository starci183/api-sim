import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed } from "./dynamics365-seed.policy"
import { dynamicsOwns, dynamicsKeep } from "./dynamics365-shop.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.shop.policy")

/** What the testing module hands out. */
interface Subject {
    readonly dynamicsOwns: typeof dynamicsOwns
    readonly dynamicsKeep: typeof dynamicsKeep
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { dynamicsOwns, dynamicsKeep } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("which shop a call belongs to", () => {
    it("keeps the tokens of the old state", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const { dynamicsKeep: keep } = await build()
        const old = { ...state, tokens: [{ value: "t1", expiresAt: "2026-01-15T04:00:00.000Z" }] }
        const fresh = { ...state, tokens: [] }

        keep?.(old, fresh)

        expect(fresh.tokens).toEqual(old.tokens)
    })

    it("is there to tell the shops apart", async () => {
        const subject = await build()

        expect(subject.dynamicsOwns).toBeInstanceOf(Function)
    })
})
