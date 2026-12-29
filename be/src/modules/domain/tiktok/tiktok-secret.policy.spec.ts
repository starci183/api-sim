import { Test } from "@nestjs/testing"
import { sameSecret } from "./tiktok-secret.policy"

const SUBJECT: unique symbol = Symbol("tiktok.secret.policy")

/** The functions under test. */
interface Subject {
    readonly sameSecret: typeof sameSecret
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sameSecret } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("comparing secrets", () => {
    it("matches the same text only, never an empty one", async () => {
        const subject = await build()

        expect(subject.sameSecret("abc", "abc")).toBe(true)
        expect(subject.sameSecret("abd", "abc")).toBe(false)
        expect(subject.sameSecret("ab", "abc")).toBe(false)
        expect(subject.sameSecret("", "")).toBe(false)
    })
})
