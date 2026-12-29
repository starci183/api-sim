import { Test } from "@nestjs/testing"
import { originRefusal, type CallOrigin, type OriginRules } from "./control-origin.policy"

const SUBJECT: unique symbol = Symbol("simulation.control-origin.policy")

/** The function under test. */
interface Subject {
    readonly originRefusal: typeof originRefusal
}

/** The function of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { originRefusal } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const RULES: OriginRules = { uiOrigin: "http://127.0.0.1:4900", publicHost: "127.0.0.1", controlHosts: ["api"] }
const HOST = "127.0.0.1:4901"

describe("originRefusal", () => {
    it("admits a program without Origin and the screens under both names of this machine", async () => {
        const subject = await build()
        const calls: ReadonlyArray<CallOrigin> = [
            { host: HOST },
            { host: "api:4901" },
            { host: HOST, origin: "http://127.0.0.1:4900" },
            { host: HOST, origin: "http://localhost:4900", fetchSite: "same-site" },
        ]

        expect(calls.map((call) => subject.originRefusal(call, RULES))).toEqual([null, null, null, null])
    })

    it("gives a screen under a public name no twin", async () => {
        const subject = await build()
        const rules: OriginRules = { uiOrigin: "https://sim.example.test", publicHost: "sim.example.test" }
        const host = "sim.example.test"

        expect(subject.originRefusal({ host, origin: "https://sim.example.test" }, rules)).toBeNull()
        expect(subject.originRefusal({ host, origin: "https://localhost" }, rules)).toBe(
            "This Origin may not call the control API.",
        )
    })

    it("refuses another port, scheme or site, and an opaque Origin", async () => {
        const subject = await build()

        for (const origin of ["http://127.0.0.1:4999", "https://127.0.0.1:4900", "https://other.example", "null"])
            expect(subject.originRefusal({ host: HOST, origin }, RULES)).toBe(
                "This Origin may not call the control API.",
            )
        expect(subject.originRefusal({ host: HOST, fetchSite: "cross-site" }, RULES)).toBe(
            "Calls from another site are refused.",
        )
    })

    it("refuses a foreign or missing Host before anything else", async () => {
        const subject = await build()

        for (const host of ["rebound.example:4901", "", undefined])
            expect(subject.originRefusal({ host, origin: RULES.uiOrigin }, RULES)).toBe("Unknown Host.")
        expect(subject.originRefusal({ host: "api:4901" }, { ...RULES, controlHosts: undefined })).toBe("Unknown Host.")
    })
})
