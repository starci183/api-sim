import { Test } from "@nestjs/testing"
import { googleSubject, sameSecret, sha256Url } from "./google-secret.policy"

const SUBJECT: unique symbol = Symbol("google.secret.policy")

/** The functions under test. */
interface Subject {
    readonly googleSubject: typeof googleSubject
    readonly sameSecret: typeof sameSecret
    readonly sha256Url: typeof sha256Url
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { googleSubject, sameSecret, sha256Url } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google secrets and ids", () => {
    it("matches the same text only, never an empty one", async () => {
        const subject = await build()
        expect(subject.sameSecret("abc", "abc")).toBe(true)
        expect(["abd", "ab", "abcd", ""].map((given) => subject.sameSecret(given, "abc"))).toEqual([
            false,
            false,
            false,
            false,
        ])
        expect(subject.sameSecret("", "")).toBe(false)
    })

    it("hashes a PKCE verifier as the example of RFC 7636 shows", async () => {
        const subject = await build()
        expect(subject.sha256Url("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
        )
    })

    it("gives each profile its own lasting account id of twenty-one digits", async () => {
        const subject = await build()
        const [an, binh] = [subject.googleSubject("p-an"), subject.googleSubject("p-binh")]
        expect(an).toMatch(/^1\d{20}$/)
        expect(subject.googleSubject("p-an")).toBe(an)
        expect(binh).not.toBe(an)
    })
})
