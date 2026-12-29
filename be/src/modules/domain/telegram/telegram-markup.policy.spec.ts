import { Test } from "@nestjs/testing"
import { inlineKeyboard, markupParam, placedButtons } from "./telegram-markup.policy"

const SUBJECT: unique symbol = Symbol("telegram.markup.policy")

/** What is under test. */
interface Subject {
    readonly inlineKeyboard: typeof inlineKeyboard
    readonly markupParam: typeof markupParam
    readonly placedButtons: typeof placedButtons
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { inlineKeyboard, markupParam, placedButtons } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const params = (markup: object) => ({ values: new Map([["reply_markup", JSON.stringify(markup)]]), files: new Map() })

describe("the keyboards of a bot", () => {
    it("come back as they were sent, row after row", async () => {
        const subject = await build()
        const inline_keyboard = [
            [
                { text: "a", callback_data: "1", style: "danger" },
                { text: "b", url: "https://example.test" },
            ],
            [
                { text: "c", copy_text: { text: "2" } },
                { text: "d", web_app: { url: "https://example.test" } },
            ],
        ]

        const { buttons } = subject.markupParam(params({ inline_keyboard }))
        const placed = subject.placedButtons("9", buttons)

        expect(placed.map(({ id, kind }) => [id, kind])).toEqual([
            ["9.0.0", "callback"],
            ["9.0.1", "url"],
            ["9.1.0", "copy"],
            ["9.1.1", "other"],
        ])
        expect(subject.inlineKeyboard(placed)).toEqual({ inline_keyboard })
    })

    it("are one of four kinds, or none", async () => {
        const subject = await build()

        expect(subject.markupParam({ values: new Map(), files: new Map() })).toEqual({
            buttons: [],
            keyboard: null,
            isRemoving: false,
            forceReply: null,
        })
        expect(subject.markupParam(params({ remove_keyboard: true })).isRemoving).toBe(true)
        expect(subject.markupParam(params({ force_reply: true, input_field_placeholder: "x" })).forceReply).toBe("x")
        expect(subject.markupParam(params({ keyboard: [["a"], []] })).keyboard?.rows).toEqual([["a"]])
        expect(subject.markupParam(params({}))).toMatchObject({ keyboard: null, forceReply: null })
    })

    it("refuse a button without a text, an action or with too much data", async () => {
        const subject = await build()

        for (const button of [{ text: " ", callback_data: "1" }, { text: "a" }, { text: "a", callback_data: "" }])
            expect(() => subject.markupParam(params({ inline_keyboard: [[button]] }))).toThrow()
    })
})
