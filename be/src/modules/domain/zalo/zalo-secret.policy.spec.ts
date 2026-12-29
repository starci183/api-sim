import { Test } from "@nestjs/testing"
import { challengeOf, matchesSecret, zaloUserId } from "./zalo-secret.policy"

const SUBJECT: unique symbol = Symbol("zalo.secret.policy")

/** The functions under test. */
interface Subject {
    readonly matchesSecret: typeof matchesSecret
    readonly challengeOf: typeof challengeOf
    readonly zaloUserId: typeof zaloUserId
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { matchesSecret, challengeOf, zaloUserId } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Zalo secrets", () => {
    it("matches the same text only, never an empty one", async () => {
        const subject = await build()

        expect(subject.matchesSecret("abc", "abc")).toBe(true)
        expect(subject.matchesSecret("abd", "abc")).toBe(false)
        expect(subject.matchesSecret("ab", "abc")).toBe(false)
        expect(subject.matchesSecret("", "abc")).toBe(false)
        expect(subject.matchesSecret("", "")).toBe(false)
    })

    it("makes the base64url SHA-256 of a PKCE verifier", async () => {
        const subject = await build()

        // the example of RFC 7636, appendix B
        expect(subject.challengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
        )
    })

    it("gives each profile a stable nineteen-digit id of its own in each scope", async () => {
        const subject = await build()
        const profiles = Array.from({ length: 200 }, (_, index) => `p-${index}`)

        const official = profiles.map((profile) => subject.zaloUserId("oa", profile, "tiem-mau"))
        const app = profiles.map((profile) => subject.zaloUserId("app", profile, "tiem-mau"))

        expect(official.filter((id) => !/^3\d{18}$/.test(id))).toEqual([])
        expect(app.filter((id) => !/^5\d{18}$/.test(id))).toEqual([])
        expect(new Set([...official, ...app]).size).toBe(400)
        expect(subject.zaloUserId("oa", "p-7", "tiem-mau")).toBe(official[7])
    })

    it("keeps the ids an app of the built-in shop has stored, and gives another shop others", async () => {
        const subject = await build()

        expect(subject.zaloUserId("oa", "p-an", "tiem-mau")).toBe("3465906121058194236")
        expect(subject.zaloUserId("app", "p-an", "tiem-mau")).toBe("5121916129617077511")
        expect(subject.zaloUserId("oa", "p-an", "second")).not.toBe("3465906121058194236")
    })
})
