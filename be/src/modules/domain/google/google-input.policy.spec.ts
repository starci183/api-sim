import { Test } from "@nestjs/testing"
import { googleFileDeleteSchema } from "./google.schema"
import { googleInput, googleRefused } from "./google-input.policy"

const SUBJECT: unique symbol = Symbol("google.input.policy")

/** The functions under test. */
interface Subject {
    readonly googleInput: typeof googleInput
    readonly googleRefused: typeof googleRefused
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { googleInput, googleRefused } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the bodies of the actions", () => {
    it("hands back the body the schema read", async () => {
        const subject = await build()
        expect(subject.googleInput({ fileId: "f" }, googleFileDeleteSchema, "shape")).toEqual({ fileId: "f" })
    })

    it("refuses a missing, wrong or surplus field with the shape to send", async () => {
        const subject = await build()
        for (const input of [undefined, {}, { fileId: 1 }, { fileId: "f", other: true }])
            await expect(
                Promise.resolve().then(() => subject.googleInput(input, googleFileDeleteSchema, '{"fileId": text}')),
            ).rejects.toMatchObject({
                code: "GOOGLE_INPUT_INVALID",
                params: { message: 'Send {"fileId": text}.' },
            })
        expect(subject.googleRefused("No.")).toMatchObject({
            code: "GOOGLE_INPUT_INVALID",
            params: { message: "No." },
        })
    })
})
