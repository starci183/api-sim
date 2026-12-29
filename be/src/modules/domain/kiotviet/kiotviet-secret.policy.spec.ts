import { Test } from "@nestjs/testing"
import { bearerOf, matchesSecret } from "./kiotviet-secret.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.secret.policy")

/** The two checks. */
interface Subject {
    readonly bearerOf: typeof bearerOf
    readonly matchesSecret: typeof matchesSecret
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { bearerOf, matchesSecret } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("secrets", () => {
    it("matches only the same text, and nothing when none is expected", async () => {
        const { matchesSecret } = await build()

        expect([matchesSecret("a", "a"), matchesSecret("a", "b"), matchesSecret("", "")]).toEqual([true, false, false])
    })

    it("reads the token of a bearer header", async () => {
        const { bearerOf } = await build()

        expect([bearerOf("Bearer abc"), bearerOf("bearer  abc"), bearerOf("Basic abc"), bearerOf(undefined)]).toEqual([
            "abc",
            "abc",
            "",
            "",
        ])
    })
})
