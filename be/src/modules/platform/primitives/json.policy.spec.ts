import { Test } from "@nestjs/testing"
import { readJson } from "./json.policy"

const SUBJECT: unique symbol = Symbol("primitives.json")

/** The functions under test. */
interface Subject {
    readonly readJson: typeof readJson
}

const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { readJson } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("readJson", () => {
    it("reads a JSON text", async () => {
        const subject = await build()
        expect(subject.readJson('{"id":1}')).toEqual({ id: 1 })
    })

    it("gives nothing for a text that is no JSON", async () => {
        const subject = await build()
        expect(subject.readJson("{")).toBeUndefined()
    })
})
