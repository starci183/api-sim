import { Test } from "@nestjs/testing"
import { TRAVELOKA_WEBHOOK } from "./traveloka-webhook.policy"

const SUBJECT: unique symbol = Symbol("traveloka.webhook.policy")

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_WEBHOOK }],
    }).compile()
    return moduleRef.get<typeof TRAVELOKA_WEBHOOK>(SUBJECT)
}

const inputOf = (appUsername: string) => ({
    body: Buffer.from("<a/>"),
    settings: { webhookUrl: "", values: { appUsername, appPassword: "word" } },
    timestampSeconds: 1,
    timestampMs: 1000,
    event: { type: "Commit", payload: "<a/>" },
    attempt: 1,
})

describe("the Traveloka calls to the app", () => {
    it("carry Basic only when the setup names a user", async () => {
        const subject = await build()

        expect(subject.sign(inputOf("app")).headers).toEqual({
            authorization: `Basic ${Buffer.from("app:word").toString("base64")}`,
        })
        expect(subject.sign(inputOf("")).headers).toEqual({})
        expect(subject.serialize("<a/>", 1).toString("utf8")).toBe("<a/>")
    })

    it("take an answer with Success or Errors and send the rest again", async () => {
        const subject = await build()
        const settings = inputOf("").settings

        expect(subject.judge({ status: 200, body: "<R><Success/></R>" }, settings)).toEqual({ ok: true })
        expect(subject.judge({ status: 200, body: "<R><Errors/></R>" }, settings)).toEqual({ ok: true })
        expect(subject.judge({ status: 200, body: "OK" }, settings)).toEqual({
            ok: false,
            failure: "body",
            retry: true,
        })
        expect(subject.judge({ status: 503, body: "<R><Success/></R>" }, settings)).toEqual({
            ok: false,
            failure: "status",
            retry: true,
        })
    })
})
