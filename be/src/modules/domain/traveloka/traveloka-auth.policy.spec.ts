import { Test } from "@nestjs/testing"
import { basicHeader, basicOf, travelokaSame } from "./traveloka-auth.policy"

const SUBJECT: unique symbol = Symbol("traveloka.auth.policy")

/** The functions under test. */
interface Policy {
    readonly basicHeader: typeof basicHeader
    readonly basicOf: typeof basicOf
    readonly travelokaSame: typeof travelokaSame
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ basicHeader, basicOf, travelokaSame }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("the Traveloka Basic header", () => {
    it("is read back, a password with a colon included", async () => {
        const subject = await build()

        expect(subject.basicOf(subject.basicHeader("user", "a:b"))).toEqual({ username: "user", password: "a:b" })
    })

    it("holds nobody when it is not Basic", async () => {
        const subject = await build()

        expect(subject.basicOf("Bearer abc")).toEqual({ username: "", password: "" })
        expect(subject.travelokaSame("", "")).toBe(false)
    })
})
