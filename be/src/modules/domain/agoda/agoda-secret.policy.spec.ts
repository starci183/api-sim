import { Test } from "@nestjs/testing"
import { matchesSecret } from "./agoda-secret.policy"

const SUBJECT: unique symbol = Symbol("agoda.secret.policy")

type Subject = { readonly matchesSecret: typeof matchesSecret }

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { matchesSecret } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("matchesSecret", () => {
    it("takes only the same text, and never an empty one", async () => {
        const { matchesSecret: matches } = await build()

        expect([matches("abc", "abc"), matches("abd", "abc"), matches("", "")]).toEqual([true, false, false])
    })
})
