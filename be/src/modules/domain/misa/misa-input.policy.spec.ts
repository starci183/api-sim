import { Test } from "@nestjs/testing"
import { misaInput } from "./misa-input.policy"
import { misaBookSchema } from "./misa.schema"

const SUBJECT: unique symbol = Symbol("misa.input.policy")

/** The functions under test. */
interface Subject {
    readonly misaInput: typeof misaInput
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { misaInput } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the body of a MISA action", () => {
    it("is read as the schema says", async () => {
        const subject = await build()
        expect(subject.misaInput({ orgRefid: "r-1" }, misaBookSchema, "x")).toEqual({ orgRefid: "r-1" })
    })

    it("is refused with the shape to send", async () => {
        const subject = await build()
        expect(() => subject.misaInput({ orgRefid: 1 }, misaBookSchema, '{"orgRefid": text}')).toThrow(
            "MISA_INPUT_INVALID",
        )
    })
})
