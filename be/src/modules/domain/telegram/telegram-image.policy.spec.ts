import { Test } from "@nestjs/testing"
import { imageOf } from "./telegram-image.policy"

const SUBJECT: unique symbol = Symbol("telegram.image.policy")

/** The function under test. */
interface Subject {
    readonly imageOf: typeof imageOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { imageOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc4, 0, 2, 0xff, 0xc0, 0, 11, 8, 0, 48, 0, 64, 3]

describe("the size of a picture", () => {
    it("is read from the frame of a JPEG, past the parts before it", async () => {
        const subject = await build()

        expect(subject.imageOf(Buffer.from(JPEG))).toEqual({ type: "image/jpeg", width: 64, height: 48 })
    })

    it("is none for a JPEG without a frame and for other bytes", async () => {
        const subject = await build()

        expect(subject.imageOf(Buffer.from(JPEG.slice(0, 12)))).toBeNull()
        expect(subject.imageOf(Buffer.from("GIF89a"))).toBeNull()
    })
})
