import { Test } from "@nestjs/testing"
import { sameSecret, clientOf, bearerOf } from "./dynamics365-token.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.token.policy")

/** What the testing module hands out. */
interface Subject {
    readonly sameSecret: typeof sameSecret
    readonly clientOf: typeof clientOf
    readonly bearerOf: typeof bearerOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sameSecret, clientOf, bearerOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the token door of Dynamics 365", () => {
    it("compares secrets whole", async () => {
        const { sameSecret: same } = await build()

        expect([same("abc", "abc"), same("abc", "abd"), same("ab", "abc")]).toEqual([true, false, false])
    })
})
