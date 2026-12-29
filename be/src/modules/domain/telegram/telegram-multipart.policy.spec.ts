import { Test } from "@nestjs/testing"
import { multipartParts } from "./telegram-multipart.policy"

const SUBJECT: unique symbol = Symbol("telegram.multipart.policy")

/** What is under test. */
interface Subject {
    readonly multipartParts: typeof multipartParts
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { multipartParts } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const body = [
    "--edge",
    'Content-Disposition: form-data; name="text"',
    "",
    "one\r\ntwo",
    "--edge",
    'Content-Disposition: form-data; name="file"; filename="a b.bin"',
    "Content-Type: application/x-sample",
    "",
    String.fromCodePoint(0, 255),
    "--edge--",
    "",
].join("\r\n")

describe("a multipart form", () => {
    it("gives its fields and files with their exact bytes", async () => {
        const subject = await build()

        const parts = subject.multipartParts("multipart/form-data; boundary=edge", Buffer.from(body, "latin1"))

        expect(parts.map(({ field, isFile }) => [field, isFile])).toEqual([
            ["text", false],
            ["file", true],
        ])
        expect(parts[0]?.upload.bytes.toString()).toBe("one\r\ntwo")
        expect(parts[1]?.upload).toEqual({
            name: "a b.bin",
            type: "application/x-sample",
            bytes: Buffer.from([0, 255]),
        })
    })

    it("is empty without a boundary", async () => {
        const subject = await build()

        expect(subject.multipartParts("multipart/form-data", Buffer.from(body))).toEqual([])
    })
})
