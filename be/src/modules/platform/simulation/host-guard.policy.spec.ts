import { Test } from "@nestjs/testing"
import { isAllowedHost } from "./host-guard.policy"

const HOST_GUARD_POLICY: unique symbol = Symbol("simulation.host-guard.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly isAllowedHost: typeof isAllowedHost
}

describe("isAllowedHost", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: HOST_GUARD_POLICY, useValue: { isAllowedHost } }],
        }).compile()
        subject = moduleRef.get<Subject>(HOST_GUARD_POLICY)
    })

    it.each(["127.0.0.1", "127.0.0.1:4911", "localhost:1", "[::1]:4911", "sim.local:4911", "api.vendor.test"])(
        "accepts %s",
        (header) => {
            expect(subject.isAllowedHost({ header, publicHost: "sim.local", others: ["api.vendor.test"] })).toBe(true)
        },
    )

    it.each([undefined, "", "evil.example", "127.0.0.1.evil.example", "localhost:abc", "evil.example:4911", "::1"])(
        "refuses %s",
        (header) => {
            expect(subject.isAllowedHost({ header, publicHost: "127.0.0.1", others: ["api.vendor.test"] })).toBe(false)
        },
    )
})
