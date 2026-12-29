import { Test } from "@nestjs/testing"
import { captionText, messageText } from "./telegram-text.policy"

/** One letter that takes two UTF-16 units. */
const WIDE = String.fromCodePoint(0x1d538)
const SUBJECT: unique symbol = Symbol("telegram.text.policy")

/** The functions under test. */
interface Subject {
    readonly messageText: typeof messageText
    readonly captionText: typeof captionText
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { messageText, captionText } }],
    }).compile()
    const subject = moduleRef.get<Subject>(SUBJECT)
    const read = (values: Readonly<Record<string, string>>) =>
        Promise.resolve().then(() => subject.messageText({ values: new Map(Object.entries(values)), files: new Map() }))
    return { subject, read }
}

describe("the text of a bot", () => {
    it.each([
        [
            "<b>a <i>b</i></b>",
            "a b",
            [
                ["bold", 0, 3],
                ["italic", 2, 1],
            ],
        ],
        [
            "<u>a</u><ins>b</ins><s>c</s><strike>d</strike><del>e</del>",
            "abcde",
            [
                ["underline", 0, 1],
                ["underline", 1, 1],
                ["strikethrough", 2, 1],
                ["strikethrough", 3, 1],
                ["strikethrough", 4, 1],
            ],
        ],
        [
            '<span class="tg-spoiler">a</span><tg-spoiler>b</tg-spoiler>',
            "ab",
            [
                ["spoiler", 0, 1],
                ["spoiler", 1, 1],
            ],
        ],
        ["<blockquote expandable>a</blockquote>", "a", [["expandable_blockquote", 0, 1]]],
        ["1 &lt; 2 &amp; &#x41;&#66; &nbsp;", "1 < 2 & AB &nbsp;", []],
        [`${WIDE} <strong>a</strong>`, `${WIDE} a`, [["bold", 3, 1]]],
    ])("reads the HTML %s", async (text, words, marks) => {
        const { read } = await build()

        const { text: shown, entities } = await read({ text, parse_mode: "HTML" })

        expect(shown).toBe(words)
        expect(entities.map(({ type, offset, length }) => [type, offset, length])).toEqual(marks)
    })

    it.each([
        [
            "*a _b_* __c__ ~d~ ||e|| `f`",
            "a b c d e f",
            ["bold", "italic", "underline", "strikethrough", "spoiler", "code"],
        ],
        [">a\n>b\nc", "a\nb\nc", ["blockquote"]],
        [">a\n**>b\n>c||", "a\nb\nc", ["blockquote", "expandable_blockquote"]],
        ["\\*a\\*", "*a*", []],
        ["```\na*b\n```", "a*b", ["pre"]],
    ])("reads the MarkdownV2 %j", async (text, words, types) => {
        const { read } = await build()

        const { text: shown, entities } = await read({ text, parse_mode: "MarkdownV2" })

        expect(shown).toBe(words)
        expect(entities.map(({ type }) => type)).toEqual(types)
    })
})

describe("what a mark carries, and what is found without one", () => {
    it.each([
        [
            "HTML",
            '<a href="https://example.test/?a=1&amp;b">x</a>',
            { type: "text_link", url: "https://example.test/?a=1&b" },
        ],
        ["MarkdownV2", "[x](https://example.test/\\))", { type: "text_link", url: "https://example.test/)" }],
        ["Markdown", "[x](https://example.test)", { type: "text_link", url: "https://example.test" }],
        ["HTML", '<pre><code class="language-ts">x</code></pre>', { type: "pre", language: "ts" }],
        ["MarkdownV2", "```ts\nx```", { type: "pre", language: "ts" }],
        ["HTML", '<tg-emoji emoji-id="5">x</tg-emoji>', { type: "custom_emoji", custom_emoji_id: "5" }],
        ["MarkdownV2", "![x](tg://emoji?id=5)", { type: "custom_emoji", custom_emoji_id: "5" }],
        [
            "HTML",
            '<tg-time unix="7" format="t">x</tg-time>',
            { type: "date_time", unix_time: 7, date_time_format: "t" },
        ],
        ["MarkdownV2", "![x](tg://time?unix=7)", { type: "date_time", unix_time: 7 }],
        ["Markdown", "*x*", { type: "bold" }],
    ])("reads what a mark carries in %s: %s", async (parse_mode, text, meaning) => {
        const { read } = await build()

        expect(await read({ text, parse_mode })).toEqual({
            text: "x",
            entities: [{ ...meaning, offset: 0, length: 1 }],
        })
    })

    it.each([
        ["HTML", "<b>a"],
        ["HTML", "a</b>"],
        ["HTML", "<b><i>a</b></i>"],
        ["HTML", "<h1>a</h1>"],
        ["HTML", "1 < 2"],
        ["HTML", "<span>a</span>"],
        ["MarkdownV2", "*a"],
        ["MarkdownV2", "a."],
        ["Markdown", "_a"],
    ])("refuses the %s %s", async (parse_mode, text) => {
        const { read } = await build()

        const [refused] = await Promise.allSettled([read({ text, parse_mode })])

        expect(JSON.stringify(refused)).toContain("can't parse entities")
    })

    it("finds addresses, commands, mentions and hashtags by itself, but not inside code", async () => {
        const { read } = await build()

        const { entities } = await read({
            text: "/gio@tiembot @ansim #toi https://example.test/a. a@example.test `/x`",
            parse_mode: "Markdown",
        })

        expect(entities.map(({ type }) => type)).toEqual(["bot_command", "mention", "hashtag", "url", "email", "code"])
    })

    it("takes the entities of the app and moves them with the blanks it cuts", async () => {
        const { read } = await build()
        const entities = JSON.stringify([
            { type: "bold", offset: 2, length: 1 },
            { type: "bold", offset: 50, length: 1 },
        ])

        expect(await read({ text: "  a  ", entities })).toEqual({
            text: "a",
            entities: [{ type: "bold", offset: 0, length: 1 }],
        })
    })

    it("lets a caption be empty but not longer than 1024", async () => {
        const { subject } = await build()
        const caption = (text: string) =>
            subject.captionText({ values: new Map([["caption", text]]), files: new Map() })

        expect(caption("").text).toBe("")
        expect(() => caption("a".repeat(1025))).toThrow()
    })
})
