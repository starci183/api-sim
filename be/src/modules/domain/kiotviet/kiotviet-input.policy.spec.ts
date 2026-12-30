import { KiotvietError } from "./errors/kiotviet.error"
import { Test } from "@nestjs/testing"
import { kiotvietBody, kiotvietChange, kiotvietInput } from "./kiotviet-input.policy"
import { sellSchema, webhookSchema } from "./kiotviet.schema"

const SUBJECT: unique symbol = Symbol("kiotviet.input.policy")

/** The readers of bodies. */
interface Subject {
    readonly kiotvietBody: typeof kiotvietBody
    readonly kiotvietChange: typeof kiotvietChange
    readonly kiotvietInput: typeof kiotvietInput
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { kiotvietBody, kiotvietChange, kiotvietInput } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const request = (text: string) => ({
    method: "POST",
    path: "/webhooks",
    query: new URLSearchParams(),
    params: {},
    headers: {},
    rawBody: Buffer.from(text),
})

describe("the body of a write", () => {
    it("refuses what is no JSON and names what is wrong", async () => {
        const { kiotvietBody } = await build()

        expect(kiotvietBody(request("no"), webhookSchema)).toMatchObject({ refusal: { status: 400 } })
        expect(kiotvietBody(request('{"Webhook":{}}'), webhookSchema)).toMatchObject({
            refusal: { json: { responseStatus: { message: "Invalid value: Webhook.Type, Webhook.Url" } } },
        })
    })

    it("answers that a thing is not there before it reads the body", async () => {
        const { kiotvietChange } = await build()
        const target = { thing: undefined, what: "The order", schema: webhookSchema }

        expect(kiotvietChange(request("no"), target, () => ({ status: 200 })).status).toBe(404)
    })

    it("refuses an action's body with the shape to send", async () => {
        const { kiotvietInput } = await build()

        expect(() => kiotvietInput({}, sellSchema, "a sale")).toThrow(KiotvietError)
    })
})
