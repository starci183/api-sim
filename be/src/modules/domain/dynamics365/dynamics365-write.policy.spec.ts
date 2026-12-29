import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed } from "./dynamics365-seed.policy"
import { stampOf, note } from "./dynamics365-write.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.write.policy")

/** What the testing module hands out. */
interface Subject {
    readonly stampOf: typeof stampOf
    readonly note: typeof note
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { stampOf, note } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("writing a record", () => {
    it("writes times to the second and notes a change in order", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const subject = await build()
        const before = state.sequence

        subject.note(state, "account", "a1", "delete")

        expect(subject.stampOf(new Date("2026-01-15T03:00:00.123Z"))).toBe("2026-01-15T03:00:00Z")
        expect(state.sequence).toBe(before + 1)
        expect(state.changes.at(-1)).toMatchObject({ table: "account", id: "a1", kind: "delete" })
    })
})
