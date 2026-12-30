import { Test } from "@nestjs/testing"
import { DomainError } from "@starci/common"
import type { InputReading } from "./input.contracts"
import { inputOf } from "./input.policy"

const SUBJECT: unique symbol = Symbol("input.policy")

/** The one reader. */
interface Subject {
    readonly inputOf: typeof inputOf
}

/** The error of an invented capability. */
class NightsError extends DomainError<"NIGHTS_INVALID"> {}

const NIGHTS: InputReading<number, "NIGHTS_INVALID"> = {
    reader: {
        safeParse: (input) => (typeof input === "number" ? { success: true, data: input } : { success: false }),
    },
    shape: "a number of nights",
    code: "NIGHTS_INVALID",
    raises: NightsError,
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { inputOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("inputOf", () => {
    it("gives the body its reader takes", async () => {
        const { inputOf: read } = await build()

        expect(read(2, NIGHTS)).toBe(2)
    })

    it("refuses any other body with the error it was given", async () => {
        const { inputOf: read } = await build()

        expect(() => read("two", NIGHTS)).toThrow(NightsError)
    })
})
