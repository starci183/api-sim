import { Test } from "@nestjs/testing"
import { tripBody } from "./trip-body.policy"
import { tripCreateGroupSchema } from "./trip.schema"

const SUBJECT: unique symbol = Symbol("trip.body.policy")

/** The function under test. */
interface Policy {
    readonly tripBody: typeof tripBody
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ tripBody }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

const request = (body: string) => ({
    method: "POST",
    path: "/x",
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.from(body),
})

describe("the body of a Trip.com call", () => {
    it("is refused when it is no JSON and names the field that is missing", async () => {
        const subject = await build()

        const broken = subject.tripBody(request("{"), tripCreateGroupSchema)
        const short = subject.tripBody(request('{"languageCode":"en-US"}'), tripCreateGroupSchema)

        expect(broken).toMatchObject({ refusal: { json: { code: "CB1005" } } })
        expect(short).toMatchObject({ refusal: { json: { code: "CB1007" } } })
    })
})
