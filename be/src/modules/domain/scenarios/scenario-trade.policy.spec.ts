import { Test } from "@nestjs/testing"
import { DEALER_WORDS, HOTEL_WORDS } from "./messages/scenario-trade.messages"
import { perTrade, spoken, tradeOf } from "./scenario-trade.policy"

const SUBJECT: unique symbol = Symbol("scenario.trade.policy")

/** What is under test. */
interface Subject {
    readonly perTrade: typeof perTrade
    readonly spoken: typeof spoken
    readonly tradeOf: typeof tradeOf
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { perTrade, spoken, tradeOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the trade of a shop", () => {
    it("is read from the kind its accounts say, in either language", async () => {
        const policy = await build()

        expect([...HOTEL_WORDS, "Boutique hotel", "HOTEL, spa"].map(policy.tradeOf)).toEqual(
            Array.from({ length: HOTEL_WORDS.length + 2 }, () => "hotel"),
        )
        expect([...DEALER_WORDS, "Car dealer", "Car showroom"].map(policy.tradeOf)).toEqual(
            Array.from({ length: DEALER_WORDS.length + 2 }, () => "dealer"),
        )
    })

    it("is goods for a shop that says neither", async () => {
        const policy = await build()

        expect(["", "Fashion", "Carpet shop"].map(policy.tradeOf)).toEqual(Array.from({ length: 3 }, () => "goods"))
    })

    it("is not guessed from a word that any trade uses", async () => {
        const policy = await build()

        expect(["Showroom", "Furniture showroom", "Phone dealer"].map(policy.tradeOf)).toEqual(
            Array.from({ length: 3 }, () => "goods"),
        )
    })
})

describe("a line of a story", () => {
    it("is said in the wording of the trade, and in one wording when it has only one", async () => {
        const policy = await build()
        const line = policy.perTrade("Any shirts left?", "Any rooms left?", "Any cars left?")

        expect(policy.spoken(line, "hotel")).toBe("Any rooms left?")
        expect(policy.spoken(line, "goods")).toBe("Any shirts left?")
        expect(policy.spoken("Thank you", "dealer")).toBe("Thank you")
    })
})
