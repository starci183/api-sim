import { Test } from "@nestjs/testing"
import { telegramStartSchema } from "./telegram.schema"
import { telegramInput, telegramInvalid } from "./telegram-input.policy"

const SUBJECT: unique symbol = Symbol("telegram.input.policy")

/** What is under test. */
interface Subject {
    readonly telegramInput: typeof telegramInput
    readonly telegramInvalid: typeof telegramInvalid
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { telegramInput, telegramInvalid } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the body of a Telegram action", () => {
    it("is read by its schema, or refused with the shape to send", async () => {
        const subject = await build()

        expect(subject.telegramInput({ profileId: "p-an" }, telegramStartSchema, "x")).toEqual({ profileId: "p-an" })
        const read = Promise.resolve().then(() => subject.telegramInput({}, telegramStartSchema, '{"profileId": text}'))
        await expect(read).rejects.toMatchObject({
            code: "TELEGRAM_INPUT_INVALID",
            params: { message: 'Send {"profileId": text}.' },
        })
        expect(subject.telegramInvalid("No.")).toMatchObject({ params: { message: "No." } })
    })
})
