import { Test } from "@nestjs/testing"
import { holderOf, madeBankAccount, SAMPLE_SHOP } from "./shop.policy"

const SUBJECT: unique symbol = Symbol("simulation.shop.policy")

/** What is under test. */
interface Subject {
    readonly holderOf: typeof holderOf
    readonly madeBankAccount: typeof madeBankAccount
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { holderOf, madeBankAccount } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("what a shop starts with", () => {
    it.each([
        ["Shop No. 1", "SHOP NO 1"],
        ["  A & B  (2) ", "A B 2"],
    ])("prints %j on a bank account as %s", async (name, holder) => {
        const { holderOf: print } = await build()

        expect(print(name)).toBe(holder)
    })

    it("prints a barred d, which is no accent, as a plain one", async () => {
        const { holderOf: print } = await build()

        expect(print(`${String.fromCodePoint(0x110)}ong ${String.fromCodePoint(0x111)}o`)).toBe("DONG DO")
    })

    it("gets the same made-up bank account every time, and another shop another", async () => {
        const { madeBankAccount: made } = await build()

        expect(made("one", "One")).toEqual(made("one", "One"))
        expect(made("one", "One").number).not.toBe(made("two", "One").number)
    })

    it("is, for the built-in one, two bank accounts on one connection, as before there were shops", () => {
        expect(SAMPLE_SHOP.bankAccounts.map(({ number, connection }) => [number, connection])).toEqual([
            ["0000111122", ""],
            ["0000333344", ""],
        ])
    })
})
