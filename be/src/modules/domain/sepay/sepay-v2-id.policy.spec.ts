import { Test } from "@nestjs/testing"
import { sepayV2Id } from "./sepay-v2-id.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2.id.policy")

/** The functions under test. */
interface Subject {
    readonly sepayV2Id: typeof sepayV2Id
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sepayV2Id } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the ids of SePay API v2", () => {
    it("are stable UUIDs, different by kind, shop and record", async () => {
        const subject = await build()
        const id = subject.sepayV2Id("transaction", "a", 1)

        expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/)
        expect(subject.sepayV2Id("transaction", "a", 1)).toBe(id)
        expect(new Set([id, subject.sepayV2Id("account", "a", 1), subject.sepayV2Id("transaction", "b", 1)]).size).toBe(
            3,
        )
    })
})
