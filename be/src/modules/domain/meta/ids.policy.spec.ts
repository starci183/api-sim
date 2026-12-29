import { Test } from "@nestjs/testing"
import { numericId, scopedIdOf } from "./ids.policy"

const SUBJECT: unique symbol = Symbol("meta.ids.policy")
/** The functions under test. */
interface Subject {
    readonly numericId: typeof numericId
    readonly scopedIdOf: typeof scopedIdOf
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ numericId, scopedIdOf }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("ids", () => {
    it("are stable, numeric and differ by page", async () => {
        const policy = await build()
        expect(policy.numericId("a", "b")).toMatch(/^[1-9]\d{15}$/)
        expect(policy.scopedIdOf("messenger", "1", "p")).toBe(policy.scopedIdOf("messenger", "1", "p"))
        expect(policy.scopedIdOf("messenger", "1", "p")).not.toBe(policy.scopedIdOf("messenger", "2", "p"))
    })
})
