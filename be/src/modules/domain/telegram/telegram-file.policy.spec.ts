import { Test } from "@nestjs/testing"
import { telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { documentOf, fileParam, keepPhoto, photoOf, samplePhoto } from "./telegram-file.policy"

const SUBJECT: unique symbol = Symbol("telegram.file.policy")

/** What is under test. */
interface Subject {
    readonly documentOf: typeof documentOf
    readonly fileParam: typeof fileParam
    readonly keepPhoto: typeof keepPhoto
    readonly photoOf: typeof photoOf
    readonly samplePhoto: typeof samplePhoto
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { documentOf, fileParam, keepPhoto, photoOf, samplePhoto } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const upload = (bytes: Buffer) => ({ name: "a.bin", type: "application/x-sample", bytes })
const params = (values: Readonly<Record<string, string>>, file?: Buffer) => ({
    values: new Map(Object.entries(values)),
    files: new Map(file ? [["document", upload(file)]] : []),
})
const png = (width: number, height: number) => {
    const bytes = Buffer.alloc(24)
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    bytes.writeUInt32BE(width, 16)
    bytes.writeUInt32BE(height, 20)
    return bytes
}

describe("the files of a bot", () => {
    it("keep the name, type and size of an upload", async () => {
        const subject = await build()
        const context = telegramContext()

        const file = subject.fileParam(params({}, Buffer.from("abc")), context, "document")

        expect(subject.documentOf(context, file)).toEqual({
            fileId: file.id,
            uniqueId: file.uniqueId,
            name: "a.bin",
            type: "application/x-sample",
            size: 3,
            url: `http://127.0.0.1:4916/files/${file.id}`,
        })
        expect(file.path).toBe("documents/file_1.bin")
    })

    it("are found under another field of the form", async () => {
        const subject = await build()

        const file = subject.fileParam(
            {
                values: new Map([["photo", "attach://document"]]),
                files: new Map([["document", upload(png(3, 2))]]),
            },
            telegramContext(),
            "photo",
        )

        expect([file.type, file.width, file.height]).toEqual(["image/png", 3, 2])
    })

    it("refuse an empty upload, a missing one and a broken address", async () => {
        const subject = await build()
        const context = telegramContext()

        expect(() => subject.fileParam(params({}, Buffer.alloc(0)), context, "document")).toThrow()
        expect(() => subject.fileParam(params({}), context, "document")).toThrow()
        expect(() => subject.fileParam(params({ document: "attach://none" }), context, "document")).toThrow()
        expect(() => subject.fileParam(params({ document: "http://" }), context, "document")).toThrow()
    })

    it("hold a photo to the documented limits", async () => {
        const subject = await build()
        const context = telegramContext()

        expect(subject.photoOf(context, subject.keepPhoto(context, png(9000, 1000)))).toMatchObject({ width: 9000 })
        expect(() => subject.keepPhoto(context, png(9001, 1000))).toThrow()
        expect(() => subject.keepPhoto(context, png(2100, 100))).toThrow()
        expect(() => subject.keepPhoto(context, Buffer.from("GIF89a"))).toThrow()
        expect(() => subject.keepPhoto(context, Buffer.concat([png(9, 9), Buffer.alloc(10 * 1_048_576)]))).toThrow()
    })

    it("lose their bytes when they are too big or too old, and stay known", async () => {
        const subject = await build()
        const context = telegramContext()
        const big = Buffer.alloc(4 * 1_048_576)

        const files = [big, big, big, Buffer.alloc(6 * 1_048_576)].map((bytes) =>
            subject.fileParam(params({}, bytes), context, "document"),
        )

        expect(files.map(({ content }) => content !== "")).toEqual([false, true, true, false])
        expect(context.state.files).toHaveLength(4)
        for (const _each of Array.from({ length: 50 })) subject.samplePhoto(context)
        expect(context.state.files).toHaveLength(50)
    })
})
