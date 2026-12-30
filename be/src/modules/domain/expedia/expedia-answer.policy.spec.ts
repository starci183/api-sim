import { Test } from "@nestjs/testing"
import { expediaErrors, expediaExpired, expediaNotFound, expediaServerError } from "./expedia-answer.policy"

const SUBJECT: unique symbol = Symbol("expedia.answer.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => expediaErrors }],
    }).compile()
    return moduleRef.get<typeof expediaErrors>(SUBJECT)
}

describe("the answers of a request that did not run", () => {
    it("has the documented shape and no body for a bad token", async () => {
        const errors = await subject()

        expect(errors(500, "INTERNAL_SERVER_ERROR", "x")).toEqual({
            status: 500,
            json: { errors: [{ message: "x", extensions: { code: "INTERNAL_SERVER_ERROR" } }] },
        })
    })

    it("answers 500, 401 and 404 in turn", async () => {
        const request = { method: "POST", path: "/", params: {}, query: new URLSearchParams(), headers: {} }
        const call = { ...request, rawBody: Buffer.alloc(0) }
        await subject()

        expect([expediaServerError(call).status, expediaExpired(call), expediaNotFound(call).status]).toEqual([
            500,
            { status: 401 },
            404,
        ])
    })
})
