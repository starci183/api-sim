import { Test } from "@nestjs/testing"
import { multipartUpload } from "./google-multipart.policy"

const SUBJECT: unique symbol = Symbol("google.multipart.policy")

/** The functions under test. */
interface Subject {
    readonly multipartUpload: typeof multipartUpload
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { multipartUpload } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

/** A `multipart/related` body of these header and content pairs, between the boundary `edge`. */
const bodyOf = (...parts: ReadonlyArray<readonly [string, string]>): Buffer =>
    Buffer.from(`${parts.map(([head, text]) => `--edge\r\n${head}\r\n\r\n${text}\r\n`).join("")}--edge--`)

describe("the multipart uploads", () => {
    it("splits the metadata from the media, quoted boundary or not", async () => {
        const subject = await build()
        const body = bodyOf(["Content-Type: application/json", '{"name":"a"}'], ["Content-Type: text/plain", "hi"])

        for (const type of ["multipart/related; boundary=edge", 'multipart/related; Boundary="edge"; x=1'])
            expect(subject.multipartUpload(type, body)).toEqual({
                metadata: '{"name":"a"}',
                mediaType: "text/plain",
                media: Buffer.from("hi"),
            })
    })

    it("keeps binary bytes, decodes base64 parts and assumes octet-stream", async () => {
        const subject = await build()
        const bytes = Buffer.from([0, 255, 13, 10, 45])
        const raw = Buffer.concat([
            Buffer.from("--edge\r\nContent-ID: a\r\n\r\n{}\r\n--edge\r\nContent-ID: b\r\n\r\n"),
            bytes,
            Buffer.from("\r\n--edge--"),
        ])
        const encoded = bodyOf(
            ["Content-Type: application/json", "{}"],
            ["Content-Type: image/png\r\nContent-Transfer-Encoding: base64", bytes.toString("base64")],
        )

        expect(subject.multipartUpload("multipart/related; boundary=edge", raw)).toMatchObject({
            mediaType: "application/octet-stream",
            media: bytes,
        })
        expect(subject.multipartUpload("multipart/related; boundary=edge", encoded)).toMatchObject({
            mediaType: "image/png",
            media: bytes,
        })
    })

    it("answers null without a boundary, with one part, unclosed or without a header break", async () => {
        const subject = await build()
        const two = bodyOf(["Content-Type: application/json", "{}"], ["Content-Type: text/plain", "x"])
        const type = "multipart/related; boundary=edge"
        const one = bodyOf(["Content-Type: application/json", "{}"])

        expect(subject.multipartUpload("multipart/related", two)).toBeNull()
        expect(subject.multipartUpload("multipart/related; boundary=other", two)).toBeNull()
        expect(subject.multipartUpload(type, one)).toBeNull()
        expect(subject.multipartUpload(type, two.subarray(0, -10))).toBeNull()
        expect(subject.multipartUpload(type, Buffer.from("--edge\r\nno\r\n--edge\r\nno\r\n--edge--"))).toBeNull()
    })
})
