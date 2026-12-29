import { Test } from "@nestjs/testing"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { formFile } from "./zalo-form.policy"

const SUBJECT: unique symbol = Symbol("zalo.form.policy")

/** The function under test. */
interface Subject {
    readonly formFile: typeof formFile
}

/** The function of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { formFile } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

/** A request whose body is `body`, sent with `contentType`. */
const requestOf = (body: Buffer, contentType?: string): SimulationRequest => ({
    method: "POST",
    path: "/v2.0/oa/upload/image",
    params: {},
    query: new URLSearchParams(),
    headers: contentType === undefined ? {} : { "content-type": contentType },
    rawBody: body,
})

/** A multipart body with one part of the given head lines. */
const formOf = (head: ReadonlyArray<string>, bytes: Buffer): Buffer =>
    Buffer.concat([Buffer.from(`--b1\r\n${head.join("\r\n")}\r\n\r\n`), bytes, Buffer.from("\r\n--b1--\r\n")])

describe("the file of a Zalo upload form", () => {
    it("keeps the name, the type and every byte of the part called file", async () => {
        const subject = await build()
        const bytes = Buffer.from([0xff, 0xd8, 0x0d, 0x0a, 0x00, 0xd9])
        const head = ['Content-Disposition: form-data; name="file"; filename="photo.jpg"', "Content-Type: image/jpeg"]
        const file = subject.formFile(requestOf(formOf(head, bytes), 'multipart/form-data; boundary="b1"'))
        expect(file).toEqual({ name: "photo.jpg", type: "image/jpeg", bytes })
    })

    it("names a part without a file name or type by the defaults", async () => {
        const subject = await build()
        const body = formOf(['Content-Disposition: form-data; name="file"'], Buffer.from("x"))
        expect(subject.formFile(requestOf(body, "multipart/form-data; boundary=b1"))).toEqual({
            name: "file",
            type: "application/octet-stream",
            bytes: Buffer.from("x"),
        })
    })

    it("answers null when the body is no form or holds no part called file", async () => {
        const subject = await build()
        const body = formOf(['Content-Disposition: form-data; name="note"'], Buffer.from("x"))
        expect(subject.formFile(requestOf(body, "multipart/form-data; boundary=b1"))).toBeNull()
        expect(subject.formFile(requestOf(body, "application/json"))).toBeNull()
        expect(subject.formFile(requestOf(body))).toBeNull()
    })
})
