import { Test } from "@nestjs/testing"
import { parseFields } from "./fields.policy"

const SUBJECT: unique symbol = Symbol("meta.fields.policy")
/** The functions under test. */
interface Subject {
    readonly parseFields: typeof parseFields
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ parseFields }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("policy.parseFields", () => {
    it("reads nesting, modifiers and aliases", async () => {
        const policy = await build()
        expect(
            policy.parseFields("id,comments.filter(stream).limit(25){id,message,from{id}},likes.summary(true).as(l)"),
        ).toEqual([
            { name: "id", alias: "id", modifiers: {}, children: null },
            {
                name: "comments",
                alias: "comments",
                modifiers: { filter: "stream", limit: "25" },
                children: [
                    { name: "id", alias: "id", modifiers: {}, children: null },
                    { name: "message", alias: "message", modifiers: {}, children: null },
                    {
                        name: "from",
                        alias: "from",
                        modifiers: {},
                        children: [{ name: "id", alias: "id", modifiers: {}, children: null }],
                    },
                ],
            },
            { name: "likes", alias: "l", modifiers: { summary: "true", as: "l" }, children: null },
        ])
    })

    it("reads an empty value as nothing", async () => {
        const policy = await build()
        expect(policy.parseFields(null)).toBeNull()
        expect(policy.parseFields("  ")).toBeNull()
    })

    it.each(["a,", "a{b", "a}", "a.limit(2", "a.limit", "a{}", "a b", "a{".repeat(9) + "a" + "}".repeat(9)])(
        "refuses %s",
        async (text) => {
            const policy = await build()
            expect(() => policy.parseFields(text)).toThrow()
        },
    )

    it("refuses an over-long value and a long broken one", async () => {
        const policy = await build()
        expect(() => policy.parseFields("a,".repeat(3000))).toThrow()
        expect(() => policy.parseFields(`${"a".repeat(3999)}!`)).toThrow()
    })
})
