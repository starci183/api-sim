import { Test } from "@nestjs/testing"
import { kiotvietTime, kiotvietWords } from "./kiotviet-words.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.words.policy")

/** The words and the times. */
interface Subject {
    readonly kiotvietTime: typeof kiotvietTime
    readonly kiotvietWords: typeof kiotvietWords
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { kiotvietTime, kiotvietWords } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("words and times", () => {
    it("writes an instant in the vendor's way, seven hours east of UTC", async () => {
        const { kiotvietTime } = await build()

        expect(kiotvietTime("2026-01-31T20:30:05.123Z")).toBe("2026-02-01T03:30:05.0000000+07:00")
    })

    it("answers an empty text for a key it does not have", async () => {
        const { kiotvietWords } = await build()

        expect(kiotvietWords("no.such.key")).toBe("")
    })
})
