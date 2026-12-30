import { mock } from "@starci/jest-preset"
import type { SimulationSignInput, SimulationWebhookPolicy } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import { BOOKING_WEBHOOK, isBookingTokenCall } from "./booking-webhook.policy"

const SUBJECT: unique symbol = Symbol("booking-webhook.policy")

const subject = { BOOKING_WEBHOOK, isBookingTokenCall }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Receipt = Parameters<SimulationWebhookPolicy["judge"]>[0]
type Sent = Parameters<SimulationWebhookPolicy["judge"]>[1]

const input = (values: Record<string, string>, payload: object) =>
    mock<SimulationSignInput>({ settings: { values, webhookUrl: "" }, event: { type: "t", payload } })

describe("how Booking.com sends a notification", () => {
    it("signs with Basic only when that is chosen, never the token call itself", async () => {
        const { BOOKING_WEBHOOK: webhook, isBookingTokenCall: isTokenCall } = await build()
        const basic = { notificationAuth: "basic", notificationClientId: "a", notificationClientSecret: "b" }
        const tokenCall = { form: "grant_type=client_credentials", notification: {}, type: "t" }

        expect(webhook.sign(input(basic, {})).headers.authorization).toBe("Basic YTpi")
        expect(webhook.sign(input({ notificationAuth: "oauth" }, {})).headers).toEqual({})
        expect(webhook.sign(input(basic, tokenCall)).headers).toEqual({})
        expect([isTokenCall(tokenCall), isTokenCall({ form: "x" })]).toEqual([true, false])
        expect(String(webhook.serialize(tokenCall, 1))).toBe(tokenCall.form)
    })

    it("counts only 200 as taken", async () => {
        const { BOOKING_WEBHOOK: webhook } = await build()

        expect(webhook.judge(mock<Receipt>({ status: 200 }), mock<Sent>())).toEqual({ ok: true })
        expect(webhook.judge(mock<Receipt>({ status: 204 }), mock<Sent>())).toMatchObject({ ok: false, retry: true })
    })
})
