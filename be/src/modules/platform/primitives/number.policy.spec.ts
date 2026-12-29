import { Test } from "@nestjs/testing"
import { numberFrom } from "./number.policy"

const SUBJECT: unique symbol = Symbol("primitives.number")

/** The function under test. */
interface Subject {
    readonly numberFrom: typeof numberFrom
}

describe("numberFrom", () => {
    it("gives the same parts one number of the asked length, and other parts another", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useValue: { numberFrom } }],
        }).compile()
        const subject = moduleRef.get<Subject>(SUBJECT)

        const first = subject.numberFrom(12, "page", "one")

        expect(first).toMatch(/^\d{12}$/)
        expect(subject.numberFrom(12, "page", "one")).toBe(first)
        expect(subject.numberFrom(12, "page", "two")).not.toBe(first)
        expect(subject.numberFrom(12, "pageone", "")).not.toBe(first)
    })
})
