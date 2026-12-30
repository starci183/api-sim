import { Test } from "@nestjs/testing"
import { placeOf, problem, schemaProblems } from "./world-problem.policy"
import { worldFileSchema } from "./world.schema"

const SUBJECT: unique symbol = Symbol("simulation.world-problem.policy")

/** What is under test. */
interface Subject {
    readonly placeOf: typeof placeOf
    readonly problem: typeof problem
    readonly schemaProblems: typeof schemaProblems
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { placeOf, problem, schemaProblems } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the mistakes of a file in words", () => {
    it("names a place as a person reads it", async () => {
        const { placeOf: place } = await build()

        expect(place(["shops", 1, "posts", 0, "on"])).toBe("shops[1].posts[0].on")
        expect(place([])).toBe("")
    })

    it("puts the values into the sentence, a dollar sign as it is", async () => {
        const { problem: tell } = await build()

        expect(tell("shops[0].logo", "no-picture", { value: "$&" })).toEqual({
            at: "shops[0].logo",
            code: "no-picture",
            values: { value: "$&" },
            message: "There is no picture $& in this file.",
        })
    })

    it.each([
        [{ shops: [{ id: "x", name: "X", followers: "9" }] }, "shops[0].followers", "type", "This must be a number."],
        [
            { shops: [{ id: "x", name: "X", followers: -1 }] },
            "shops[0].followers",
            "small",
            "This number must be at least 0.",
        ],
        [
            { shops: [{ id: "x", name: "x".repeat(61) }] },
            "shops[0].name",
            "long",
            "This text must have at most 60 characters.",
        ],
        [{ shops: [{ id: "x" }] }, "shops[0].name", "required", "This is missing."],
        [{ shops: [{ id: "X Y", name: "X" }] }, "shops[0].id", "form", "This text does not have the right form."],
        [{ shops: [{ id: "x", name: "X", logos: 1 }] }, "shops[0].logos", "unknown", "There is no field logos here."],
        [{ people: [] }, "people", "few", "This list must have at least 1 entries."],
        [
            { shops: [{ id: "x", name: "X", posts: [{ on: "blog", text: "", at: "-1d" }] }] },
            "shops[0].posts[0].on",
            "choice",
            "This must be one of: facebook, instagram.",
        ],
    ])("tells what is wrong with %j", async (change, at, code, message) => {
        const { schemaProblems: tell } = await build()
        const file = { apiSimWorld: 1, people: [{ id: "p", name: "P" }], shops: [{ id: "x", name: "X" }], ...change }

        const found = worldFileSchema.safeParse(file).error?.issues.flatMap((issue) => tell(file, issue))

        expect(found).toMatchObject([{ at, code, message }])
    })
})
