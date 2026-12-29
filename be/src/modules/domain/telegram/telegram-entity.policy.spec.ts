import { Test } from "@nestjs/testing"
import { dateTime, entityText, trimmed, utf8Length, withFound } from "./telegram-entity.policy"

const SUBJECT: unique symbol = Symbol("telegram.entity.policy")

/** What is under test. */
interface Subject {
    readonly dateTime: typeof dateTime
    readonly entityText: typeof entityText
    readonly trimmed: typeof trimmed
    readonly utf8Length: typeof utf8Length
    readonly withFound: typeof withFound
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { dateTime, entityText, trimmed, utf8Length, withFound } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("formatting", () => {
    it("moves with the blanks that are cut and never points outside", async () => {
        const subject = await build()
        const entities = [
            { type: "bold", offset: 0, length: 2 },
            { type: "italic", offset: 2, length: 5 },
        ]

        expect(subject.trimmed({ text: "  ab  ", entities })).toEqual({
            text: "ab",
            entities: [{ type: "italic", offset: 0, length: 2 }],
        })
    })

    it("is found in plain words, the first kind first, and in the order of the text", async () => {
        const subject = await build()
        const text = "see https://example.test/#menu and /start@samplebot"

        const { entities } = subject.withFound({ text, entities: [] })

        expect(entities.map((entity) => [entity.type, subject.entityText(text, entity)])).toEqual([
            ["url", "https://example.test/#menu"],
            ["bot_command", "/start@samplebot"],
        ])
    })

    it("writes a date with its format only when there is one, and counts bytes", async () => {
        const subject = await build()

        expect(subject.dateTime("7", "")).toEqual({ type: "date_time", unix_time: 7 })
        expect(subject.dateTime("x", "t")).toEqual({ type: "date_time", unix_time: 0, date_time_format: "t" })
        expect(subject.utf8Length("€")).toBe(3)
    })
})
