import { Test } from "@nestjs/testing"
import { bearerToken, matchesSecret } from "./secret.policy"

const SUBJECT: unique symbol = Symbol("secret.policy")

/** The two checks. */
interface Subject {
    readonly bearerToken: typeof bearerToken
    readonly matchesSecret: typeof matchesSecret
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { bearerToken, matchesSecret } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("secrets", () => {
    it("matches only the same text, and nothing when none is expected", async () => {
        const { matchesSecret } = await build()

        expect(matchesSecret("abc", "abc")).toBe(true)
        expect([
            matchesSecret("abd", "abc"),
            matchesSecret("ab", "abc"),
            matchesSecret("abc ", "abc"),
            matchesSecret("", "abc"),
            matchesSecret("", ""),
        ]).toEqual([false, false, false, false, false])
    })

    it("reads the token of a bearer header", async () => {
        const { bearerToken } = await build()

        expect([
            bearerToken("Bearer abc"),
            bearerToken("bearer  abc"),
            bearerToken("Basic abc"),
            bearerToken(undefined),
        ]).toEqual(["abc", "abc", "", ""])
    })
})
