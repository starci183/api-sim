import { Test } from "@nestjs/testing"
import { paymentCode } from "./sepay-code.policy"

const SUBJECT: unique symbol = Symbol("sepay.code.policy")

/** The function under test. */
interface Subject {
    readonly paymentCode: typeof paymentCode
}

/** The function, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { paymentCode } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the payment code", () => {
    it("is the word that starts with the prefix, in any case, and nothing else", async () => {
        const subject = await build()

        expect(subject.paymentCode("CK dh12a ok", "DH")).toBe("dh12a")
        expect(subject.paymentCode("ADH12", "DH")).toBeNull()
        expect(subject.paymentCode("DH 12", "DH")).toBeNull()
        expect(subject.paymentCode("DH12", "")).toBeNull()
        expect(subject.paymentCode("a.b7", "a.")).toBe("a.b7")
    })
})
