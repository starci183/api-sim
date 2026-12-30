import { Test } from "@nestjs/testing"
import { tripError, tripUnauthorized } from "./trip-answer.policy"

const SUBJECT: unique symbol = Symbol("trip.answer.policy")

/** The functions under test. */
interface Policy {
    readonly tripError: typeof tripError
    readonly tripUnauthorized: typeof tripUnauthorized
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ tripError, tripUnauthorized }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

const request = (path: string) => ({
    method: "POST",
    path,
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.alloc(0),
})

describe("the Trip.com answers", () => {
    it("tell a refusal in the body with HTTP 200", async () => {
        const subject = await build()

        expect(subject.tripError("CB1001", "no").status).toBe(200)
        expect(subject.tripError("CB1001", "no").json).toMatchObject({ status: "Failed", code: "CB1001" })
    })

    it("name a refused caller with the code of the API called", async () => {
        const subject = await build()

        expect(subject.tripUnauthorized(request("/order/v2/json/x")).json).toMatchObject({ code: "CB0001" })
        expect(subject.tripUnauthorized(request("/static/im/v2/x")).json).toMatchObject({ code: "BM000018" })
    })
})
