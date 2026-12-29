import { Test } from "@nestjs/testing"
import { PICTURE_MAX_BYTES, readPicture, SAMPLE_PICTURE } from "./picture.policy"

const PICTURE_POLICY: unique symbol = Symbol("simulation.picture")
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const url = (type: string, bytes: Buffer) => `data:${type};base64,${bytes.toString("base64")}`

/** The policy under test. */
interface PicturePolicy {
    readonly readPicture: typeof readPicture
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: PICTURE_POLICY, useFactory: () => ({ readPicture }) }],
    }).compile()
    return moduleRef.get<PicturePolicy>(PICTURE_POLICY)
}

describe("picture rules", () => {
    it("reads the type from the bytes, not from the name", async () => {
        const subject = await build()

        expect(subject.readPicture(url("image/jpeg", Buffer.from(PNG)))?.type).toBe("image/png")
        expect(subject.readPicture(url(SAMPLE_PICTURE.type, Buffer.from(SAMPLE_PICTURE.content, "base64")))).toEqual(
            SAMPLE_PICTURE,
        )
    })

    it("refuses anything that is no JPEG or PNG of at most one megabyte", async () => {
        const subject = await build()
        const most = Buffer.concat([Buffer.from(PNG), Buffer.alloc(PICTURE_MAX_BYTES - PNG.length)])

        expect(subject.readPicture(url("image/png", most))).not.toBeNull()
        expect(subject.readPicture(url("image/png", Buffer.concat([most, Buffer.alloc(1)])))).toBeNull()
        expect(subject.readPicture(url("image/svg+xml", Buffer.from("<svg/>")))).toBeNull()
        expect(subject.readPicture(url("image/png", Buffer.from("<svg/>")))).toBeNull()
        expect(subject.readPicture("https://example.test/a.png")).toBeNull()
    })
})
