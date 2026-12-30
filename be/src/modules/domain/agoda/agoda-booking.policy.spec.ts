import { Test } from "@nestjs/testing"
import { dayAfter, nightsOf } from "./agoda-booking.policy"

const SUBJECT: unique symbol = Symbol("agoda.booking.policy")

type Subject = { readonly dayAfter: typeof dayAfter; readonly nightsOf: typeof nightsOf }

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { dayAfter, nightsOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the days of a stay", () => {
    it("counts over the end of a month and back", async () => {
        const subject = await build()

        expect(subject.dayAfter("2026-02-28", 2)).toBe("2026-03-02")
        expect(subject.nightsOf({ arrival: "2026-02-28", departure: "2026-03-02" })).toBe(2)
    })
})
