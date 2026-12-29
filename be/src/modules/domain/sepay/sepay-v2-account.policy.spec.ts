import { Test } from "@nestjs/testing"
import { sepaySeed } from "./sepay-seed.policy"
import { accountFault, sepayV2Accounts } from "./sepay-v2-account.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2.account.policy")

/** The functions under test. */
interface Subject {
    readonly accountFault: typeof accountFault
    readonly sepayV2Accounts: typeof sepayV2Accounts
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { accountFault, sepayV2Accounts } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const source = () => ({
    state: sepaySeed(new Date("2026-01-15T03:00:00.000Z")),
    shopId: "tiem-mau",
    hasWebhook: false,
})

describe("the accounts of SePay API v2", () => {
    it("filters by bank, and holds no inactive account", async () => {
        const subject = await build()
        const { state } = source()
        const bank = state.accounts[0]?.bank ?? ""

        expect(
            subject.sepayV2Accounts(source(), new URLSearchParams({ bank_short_name: bank.toLowerCase() })),
        ).not.toHaveLength(0)
        expect(subject.sepayV2Accounts(source(), new URLSearchParams("bank_short_name=none"))).toEqual([])
        expect(subject.sepayV2Accounts(source(), new URLSearchParams("active=0"))).toEqual([])
    })

    it("refuses an order that is neither asc nor desc", async () => {
        const subject = await build()
        expect(subject.accountFault(new URLSearchParams("accumulated_sort=up"))).toContain("accumulated_sort")
    })
})
