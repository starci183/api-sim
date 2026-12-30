import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { Test } from "@nestjs/testing"
import { kiotvietKeep, kiotvietOwns } from "./kiotviet-shop.policy"
import { kiotvietSeed } from "./kiotviet-seed.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.shop.policy")

/** What tells stores apart and what a reset keeps. */
interface Subject {
    readonly kiotvietKeep: typeof kiotvietKeep
    readonly kiotvietOwns: typeof kiotvietOwns
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { kiotvietKeep, kiotvietOwns } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const store = () => kiotvietSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

describe("the store a request belongs to", () => {
    it("is told by the client id of the token call, and by a token it gave", async () => {
        const { kiotvietOwns } = await build()
        const state = store()
        state.tokens = [{ value: "tok", expiresAt: "2026-01-16T00:00:00.000Z" }]
        const connection = { state, place: null, settings: { webhookUrl: "", values: { clientId: "sim_kv_1" } } }
        const request = (path: string, body: string, authorization?: string) => ({
            method: "POST",
            path,
            query: new URLSearchParams(),
            params: {},
            headers: { authorization: authorization ?? "" },
            rawBody: Buffer.from(body),
        })

        expect([
            kiotvietOwns(request("/connect/token", "client_id=sim_kv_1"), connection),
            kiotvietOwns(request("/connect/token", "client_id=other"), connection),
            kiotvietOwns(request("/branches", "", "Bearer tok"), connection),
            kiotvietOwns(request("/branches", "", "Bearer other"), connection),
        ]).toEqual([true, false, true, false])
    })

    it("keeps the tokens and the registrations over a reset", async () => {
        const { kiotvietKeep } = await build()
        const old = store()
        old.tokens = [{ value: "tok", expiresAt: "2026-01-16T00:00:00.000Z" }]
        const fresh = store()

        kiotvietKeep(old, fresh)

        expect(fresh.tokens).toEqual(old.tokens)
        expect(fresh.webhooks).toEqual(old.webhooks)
    })
})
