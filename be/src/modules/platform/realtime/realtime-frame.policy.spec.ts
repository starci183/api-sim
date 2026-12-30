import { Test } from "@nestjs/testing"
import { idOf, memberOf, placeAfter, takesFrame } from "./realtime-frame.policy"

const FRAME_POLICY: unique symbol = Symbol("realtime-frame.policy")
/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly idOf: typeof idOf
    readonly memberOf: typeof memberOf
    readonly placeAfter: typeof placeAfter
    readonly takesFrame: typeof takesFrame
}

const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: FRAME_POLICY, useValue: { idOf, memberOf, placeAfter, takesFrame } }],
    }).compile()
    return moduleRef.get<Subject>(FRAME_POLICY)
}

describe("realtime frames", () => {
    it("keys a topic by its owner and, if it has one, its part", async () => {
        const subject = await build()

        expect(subject.memberOf({ channel: "c", owner: "u" })).toBe('["u"]')
        expect(subject.memberOf({ channel: "c", owner: "u", part: "a" })).toBe('["u","a"]')
    })

    it("gives the whole channel every frame, and a part only its own and everyone's", async () => {
        const subject = await build()

        expect(subject.takesFrame(undefined, { reach: "none" })).toBe(true)
        expect(subject.takesFrame("a", { reach: "every" })).toBe(true)
        expect(subject.takesFrame("a", { reach: "only", only: "a" })).toBe(true)
        expect(subject.takesFrame("a", { reach: "none" })).toBe(false)
        expect(subject.takesFrame("a", { reach: "only", only: "b" })).toBe(false)
    })

    it("reads the place of an id of its own run, and nothing of another", async () => {
        const subject = await build()

        expect(subject.placeAfter("r", subject.idOf("r", 7))).toBe(7)
        expect(subject.placeAfter("r", "older.7")).toBe(0)
        expect(subject.placeAfter("r", "r.x")).toBe(0)
    })
})
