import { Test } from "@nestjs/testing"
import { zaloInput, zaloRefused } from "./zalo-input.policy"
import { zaloDeliveredSchema } from "./zalo.schema"

const SUBJECT: unique symbol = Symbol("zalo.input.policy")

/** The functions under test. */
interface Subject {
    readonly zaloInput: typeof zaloInput
    readonly zaloRefused: typeof zaloRefused
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { zaloInput, zaloRefused } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the body of a Zalo action", () => {
    it("answers the body the schema reads", async () => {
        const subject = await build()

        expect(subject.zaloInput({ messageId: "m1" }, zaloDeliveredSchema, "shape")).toEqual({ messageId: "m1" })
    })

    it("refuses a wrong or missing body with the shape to send", async () => {
        const subject = await build()

        for (const input of [undefined, {}, { messageId: 1 }, { messageId: "m", more: 1 }]) {
            const read = Promise.resolve().then(() =>
                subject.zaloInput(input, zaloDeliveredSchema, '{"messageId": text}'),
            )
            await expect(read).rejects.toMatchObject({
                code: "ZALO_INPUT_INVALID",
                params: { message: 'Send {"messageId": text}.' },
            })
        }
    })

    it("keeps the sentence of a refusal", async () => {
        const subject = await build()

        expect(subject.zaloRefused("No.")).toMatchObject({ code: "ZALO_INPUT_INVALID", params: { message: "No." } })
    })
})
