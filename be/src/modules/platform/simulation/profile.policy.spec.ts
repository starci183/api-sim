import { Test } from "@nestjs/testing"
import { SimulationErrorCode } from "./errors/simulation.error"
import { newProfile, SEED_PROFILES, withInput } from "./profile.policy"

const PROFILE_POLICY: unique symbol = Symbol("simulation.profile.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly newProfile: typeof newProfile
    readonly withInput: typeof withInput
}

const current = { id: "p", name: "A", email: "a@example.test", phone: "84900000001", color: "teal" }
const refused = SimulationErrorCode.InputInvalid

describe("profiles", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: PROFILE_POLICY, useValue: { newProfile, withInput } }],
        }).compile()
        subject = moduleRef.get<Subject>(PROFILE_POLICY)
    })

    it("forces the address to example.test and normalises the phone", () => {
        expect(subject.withInput(current, { email: "Real.Person@gmail.com", phone: "0912 345 678" })).toEqual({
            ...current,
            email: "real.person@example.test",
            phone: "84912345678",
        })
    })

    it.each([{ name: " " }, { name: "x".repeat(61) }, { email: "@x" }, { phone: "12" }, { color: "#000" }])(
        "refuses %j",
        (input) => {
            expect(() => subject.withInput(current, input)).toThrow(refused)
        },
    )

    it("requires a name and makes up the rest of a new profile", () => {
        expect(() => subject.newProfile("p-1", 1, {})).toThrow(refused)
        expect(subject.newProfile("p-1", 1, { name: "B" })).toEqual({
            id: "p-1",
            name: "B",
            email: "user1@example.test",
            phone: "84900000001",
            color: "orange",
        })
    })

    it("seeds five people at example.test", () => {
        expect(SEED_PROFILES).toHaveLength(5)
        expect(SEED_PROFILES.every((profile) => profile.email.endsWith("@example.test"))).toBe(true)
    })
})
