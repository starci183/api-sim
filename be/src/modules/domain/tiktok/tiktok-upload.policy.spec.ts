import { Test } from "@nestjs/testing"
import { chunksFit } from "./tiktok-upload.policy"

const SUBJECT: unique symbol = Symbol("tiktok.upload.policy")

/** The functions under test. */
interface Subject {
    readonly chunksFit: typeof chunksFit
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { chunksFit } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const MB = 1_048_576

describe("the chunk rules", () => {
    it("sends a small file whole and lets the last chunk take the rest", async () => {
        const subject = await build()

        expect(subject.chunksFit(MB, MB, 1)).toBe(true)
        expect(subject.chunksFit(MB, MB / 2, 2)).toBe(false)
        expect(subject.chunksFit(50_000_123, 10_000_000, 5)).toBe(true)
        expect(subject.chunksFit(50_000_123, 10_000_000, 6)).toBe(false)
        expect(subject.chunksFit(20 * MB, 4 * MB, 5)).toBe(false)
        expect(subject.chunksFit(200 * MB, 65 * MB, 3)).toBe(false)
        expect(subject.chunksFit(6 * MB, 7 * MB, 0)).toBe(false)
    })
})
