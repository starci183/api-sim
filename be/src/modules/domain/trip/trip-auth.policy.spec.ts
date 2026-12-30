import { createHash } from "node:crypto"
import { Test } from "@nestjs/testing"
import { tripAuthorization, tripSame } from "./trip-auth.policy"

const SUBJECT: unique symbol = Symbol("trip.auth.policy")

/** The two functions of the policy. */
interface Policy {
    readonly tripAuthorization: typeof tripAuthorization
    readonly tripSame: typeof tripSame
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ tripAuthorization, tripSame }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("the Trip.com authorization", () => {
    it("is the lower-case SHA-256 of name and password joined by a colon", async () => {
        const subject = await build()

        expect(subject.tripAuthorization("name", "word")).toBe(createHash("sha256").update("name:word").digest("hex"))
    })

    it("takes only an equal secret and never an empty one", async () => {
        const subject = await build()

        expect(subject.tripSame("abc", "abc")).toBe(true)
        expect(subject.tripSame("abd", "abc")).toBe(false)
        expect(subject.tripSame("", "")).toBe(false)
    })
})
