import { Test } from "@nestjs/testing"
import { readMarkdown, readMarkdownV2 } from "./telegram-markdown.policy"

const SUBJECT: unique symbol = Symbol("telegram.markdown.policy")

/** What is under test. */
interface Subject {
    readonly readMarkdown: typeof readMarkdown
    readonly readMarkdownV2: typeof readMarkdownV2
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { readMarkdown, readMarkdownV2 } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Markdown of a message", () => {
    it("nests in the second version", async () => {
        const subject = await build()

        const { text, entities } = subject.readMarkdownV2("*a _b_*")

        expect(text).toBe("a b")
        expect(entities.map(({ type }) => type).toSorted()).toEqual(["bold", "italic"])
    })

    it("needs its reserved characters escaped in the second version, and not in the first", async () => {
        const subject = await build()

        for (const sign of ".!-=(){}#+") {
            expect(() => subject.readMarkdownV2(`a${sign}`)).toThrow()
            expect(subject.readMarkdownV2(`a\\${sign}`).text).toBe(`a${sign}`)
            expect(subject.readMarkdown(`a${sign}`).text).toBe(`a${sign}`)
        }
    })

    it("keeps everything inside code as it is", async () => {
        const subject = await build()

        expect(subject.readMarkdownV2("`a*b.`")).toEqual({
            text: "a*b.",
            entities: [{ type: "code", offset: 0, length: 4 }],
        })
        expect(subject.readMarkdown("```\na_b```").entities[0]?.type).toBe("pre")
    })

    it("refuses a mark without an end", async () => {
        const subject = await build()

        for (const text of ["*a", "[a", "`a", "||a"]) expect(() => subject.readMarkdownV2(text)).toThrow()
        expect(() => subject.readMarkdown("[a")).toThrow()
        expect(subject.readMarkdown("\\_a").text).toBe("_a")
    })
})
