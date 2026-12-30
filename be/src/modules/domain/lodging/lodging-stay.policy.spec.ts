import { Test } from "@nestjs/testing"
import { lodgingDay, lodgingName, lodgingNewestOf, lodgingNights } from "./lodging-stay.policy"

const SUBJECT: unique symbol = Symbol("lodging.stay.policy")

/** The functions under test. */
interface Policy {
    readonly lodgingDay: typeof lodgingDay
    readonly lodgingName: typeof lodgingName
    readonly lodgingNights: typeof lodgingNights
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ lodgingDay, lodgingName, lodgingNights }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("a stay at a hotel", () => {
    it("takes the day where the hotel stands, also between midnight and seven", async () => {
        const subject = await build()

        expect(subject.lodgingDay(Date.parse("2026-12-29T23:27:00Z"))).toBe("2026-12-30")
        expect(subject.lodgingDay(Date.parse("2026-12-29T16:59:00Z"))).toBe("2026-12-29")
    })

    it("counts the nights up to the day before check-out", async () => {
        const subject = await build()

        expect(subject.lodgingNights("2027-01-31", "2027-02-02")).toEqual(["2027-01-31", "2027-02-01"])
    })

    it("takes the last word of a name as the given one", async () => {
        const subject = await build()

        expect(subject.lodgingName("Tran Thi An")).toEqual({ given: "An", family: "Tran Thi" })
    })
})

describe("the newest stay of a person", () => {
    it("is the first of theirs in a list kept newest first, or none", () => {
        const stays = [
            { id: "3", profileId: "a" },
            { id: "2", profileId: "b" },
            { id: "1", profileId: "b" },
        ]

        expect([lodgingNewestOf(stays, "b"), lodgingNewestOf(stays, "c")]).toEqual(["2", null])
    })
})
