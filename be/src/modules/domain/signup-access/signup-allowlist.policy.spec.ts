import { Test } from "@nestjs/testing"
import { isAdmitted, isClosed } from "./signup-allowlist.policy"

const ALLOWLIST_POLICY: unique symbol = Symbol("signup-access.allowlist.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly isAdmitted: typeof isAdmitted
    readonly isClosed: typeof isClosed
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: ALLOWLIST_POLICY, useValue: { isAdmitted, isClosed } }],
    }).compile()
    return moduleRef.get<Subject>(ALLOWLIST_POLICY)
}

describe("isAdmitted", () => {
    it.each([
        [null, "bo@example.test", true],
        [["ann@example.test"], " Ann@Example.test ", true],
        [["ann@example.test"], "bo@example.test", false],
        [[], "ann@example.test", false],
    ])("with the list %j, says of %j: %s", async (allowlist, email, admitted) => {
        const policy = await build()

        expect(policy.isAdmitted({ allowlist }, email)).toBe(admitted)
    })
})

describe("isClosed", () => {
    it("is true for an empty list only", async () => {
        const policy = await build()

        expect(policy.isClosed({ allowlist: [] })).toBe(true)
        expect(policy.isClosed({ allowlist: ["ann@example.test"] })).toBe(false)
        expect(policy.isClosed({ allowlist: null })).toBe(false)
    })
})
