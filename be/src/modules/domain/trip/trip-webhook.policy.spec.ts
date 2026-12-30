import { createHash } from "node:crypto"
import { Test } from "@nestjs/testing"
import { TRIP_WEBHOOK } from "./trip-webhook.policy"

const SUBJECT: unique symbol = Symbol("trip.webhook.policy")

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRIP_WEBHOOK }],
    }).compile()
    return moduleRef.get<typeof TRIP_WEBHOOK>(SUBJECT)
}

const settingsOf = (callbackAuth: string) => ({
    webhookUrl: "",
    values: { partnerCode: "880100", callbackAuth, appUsername: "user", appPassword: "word" },
})

const inputOf = (callbackAuth: string) => ({
    body: Buffer.from("{}"),
    settings: settingsOf(callbackAuth),
    timestampSeconds: 1,
    timestampMs: 1000,
    event: { type: "bookingCreateRQ", payload: {} },
    attempt: 1,
})

describe("the Trip.com calls to the app", () => {
    it("carry the headers the setup asks for", async () => {
        const subject = await build()
        const hash = createHash("sha256").update("user:word").digest("hex")

        expect(subject.sign(inputOf("code")).headers).toEqual({ code: "880100", authorization: hash })
        expect(subject.sign(inputOf("basic")).headers).toEqual({
            authorization: `Basic ${Buffer.from("user:word").toString("base64")}`,
        })
        expect(subject.sign(inputOf("none")).headers).toEqual({})
    })

    it("take any answer with a status, a refusal too, and try again for the rest", async () => {
        const subject = await build()
        const settings = settingsOf("none")

        expect(subject.judge({ status: 200, body: '{"status":"Failed"}' }, settings)).toEqual({ ok: true })
        expect(subject.judge({ status: 200, body: "OK" }, settings)).toEqual({
            ok: false,
            failure: "body",
            retry: true,
        })
        expect(subject.judge({ status: 500, body: '{"status":"Reserved"}' }, settings)).toEqual({
            ok: false,
            failure: "status",
            retry: true,
        })
    })
})
