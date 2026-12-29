import { Test } from "@nestjs/testing"
import { matchesSecret, misaGuid, misaTime } from "./misa-format.policy"

const SUBJECT: unique symbol = Symbol("misa.format.policy")

/** The functions under test. */
interface Subject {
    readonly matchesSecret: typeof matchesSecret
    readonly misaGuid: typeof misaGuid
    readonly misaTime: typeof misaTime
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { matchesSecret, misaGuid, misaTime } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("MISA values", () => {
    it("writes a moment in Vietnam time without a zone", async () => {
        const subject = await build()
        expect(subject.misaTime("2026-01-15T20:30:00.000Z")).toBe("2026-01-16T03:30:00")
    })

    it("makes the same GUID from the same words only", async () => {
        const subject = await build()
        expect(subject.misaGuid("a", "b")).toBe(subject.misaGuid("a", "b"))
        expect(subject.misaGuid("a", "b")).not.toBe(subject.misaGuid("a", "c"))
        expect(subject.misaGuid("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
    })

    it("never matches an empty secret", async () => {
        const subject = await build()
        expect(subject.matchesSecret("", "")).toBe(false)
        expect(subject.matchesSecret("key", "key")).toBe(true)
        expect(subject.matchesSecret("key ", "key")).toBe(false)
    })
})
