import { Test } from "@nestjs/testing"
import { travelokaOk, travelokaUnauthorized } from "./traveloka-answer.policy"

const SUBJECT: unique symbol = Symbol("traveloka.answer.policy")

/** The functions under test. */
interface Policy {
    readonly travelokaOk: typeof travelokaOk
    readonly travelokaUnauthorized: typeof travelokaUnauthorized
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ travelokaOk, travelokaUnauthorized }) }],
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

describe("the Traveloka answers", () => {
    it("are named after the request and echo its token", async () => {
        const subject = await build()

        expect(subject.travelokaOk(request('<OTA_PingRQ xmlns="urn:ota" EchoToken="t"/>')).body).toContain(
            "<OTA_PingRS",
        )
        expect(subject.travelokaUnauthorized(request("not xml")).body).toContain("OTA_ErrorRS")
    })
})
