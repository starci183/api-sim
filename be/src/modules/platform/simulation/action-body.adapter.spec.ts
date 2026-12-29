import { Test } from "@nestjs/testing"
import { Readable } from "node:stream"
import { actionBodyParser } from "./action-body.adapter"
import { ACTION_BODY_LIMIT_BYTES } from "./action-body.policy"

const PARSER: unique symbol = Symbol("simulation.action-body")

/** A `POST` whose body is `size` bytes of JSON text, as much of a request as the parser reads. */
const request = (url: string, size: number, method = "POST"): Readable => {
    const body = JSON.stringify({ picture: "a".repeat(size - 14) })
    const headers = { "content-type": "application/json", "content-length": String(Buffer.byteLength(body)) }
    // A readable only: the parser takes a stream whose writable side ended for a request already read.
    return Object.assign(Readable.from([Buffer.from(body)]), { method, url, headers })
}

describe("actionBodyParser", () => {
    let parse: ReturnType<typeof actionBodyParser>

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: PARSER, useFactory: actionBodyParser }],
        }).compile()
        parse = moduleRef.get<ReturnType<typeof actionBodyParser>>(PARSER)
    })

    /** Runs the parser over the request and answers what it handed on. */
    const run = (input: Readable): Promise<unknown> =>
        new Promise((resolve) => {
            Reflect.apply(parse, undefined, [input, {}, (error?: unknown) => resolve(error)])
        })

    it("reads an action body over the default limit", async () => {
        const input = request("/_sim/meta/sendMessage", 1_400_000)

        await expect(run(input)).resolves.toBeUndefined()
        expect(input).toHaveProperty("body.picture")
    })

    it("refuses an action body over its own limit", async () => {
        const input = request("/_sim/meta/sendMessage", ACTION_BODY_LIMIT_BYTES + 1)

        await expect(run(input)).resolves.toMatchObject({ status: 413 })
    })

    it("reads a changed shop with two pictures, which an action could not carry", async () => {
        const input = request("/_sim/shops/tiem-mau", 2_800_000, "PATCH")

        await expect(run(input)).resolves.toBeUndefined()
        expect(input).toHaveProperty("body.picture")
    })

    it("leaves every other door to the default parser", async () => {
        const input = request("/auth/signup", 200_000)

        await expect(run(input)).resolves.toBeUndefined()
        expect(Reflect.get(input, "body")).toBeUndefined()
    })

    it("is not named like the default parser, which Nest would then leave out", () => {
        expect(parse.name).not.toBe("jsonParser")
    })
})
