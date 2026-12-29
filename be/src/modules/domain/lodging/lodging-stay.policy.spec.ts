import { Test } from "@nestjs/testing"
import { lodgingName, lodgingNights } from "./lodging-stay.policy"

const SUBJECT: unique symbol = Symbol("lodging.stay.policy")

/** The functions under test. */
interface Policy {
    readonly lodgingName: typeof lodgingName
    readonly lodgingNights: typeof lodgingNights
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ lodgingName, lodgingNights }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("a stay at a hotel", () => {
    it("counts the nights up to the day before check-out", async () => {
        const subject = await build()

        expect(subject.lodgingNights("2027-01-31", "2027-02-02")).toEqual(["2027-01-31", "2027-02-01"])
    })

    it("takes the last word of a name as the given one", async () => {
        const subject = await build()

        expect(subject.lodgingName("Tran Thi An")).toEqual({ given: "An", family: "Tran Thi" })
    })
})
