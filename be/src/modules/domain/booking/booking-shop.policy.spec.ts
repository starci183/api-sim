import { mock } from "@starci/jest-preset"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { Test } from "@nestjs/testing"
import { bookingKeep, bookingOwns } from "./booking-shop.policy"

const SUBJECT: unique symbol = Symbol("booking-shop.policy")

const subject = { bookingKeep, bookingOwns }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Shop = Parameters<typeof bookingOwns>[1]

const shop = mock<Shop>({
    state: mock<BookingStore>({ tokens: [{ jwt: "a.b.c", expiresAt: "" }] }),
    settings: { values: { clientId: "sim_bk_1" }, webhookUrl: "" },
})

const call = (path: string, headers: Record<string, string>, body = "") =>
    mock<SimulationRequest>({ path, headers, rawBody: Buffer.from(body), query: new URLSearchParams() })

describe("which Booking.com shop a call is for", () => {
    it("goes by the client id at the token call and by the token elsewhere", async () => {
        const { bookingOwns: owns } = await build()
        const token = (id: string) =>
            call(
                "/token-based-authentication/exchange",
                { "content-type": "application/json" },
                JSON.stringify({ client_id: id }),
            )

        expect([owns(token("sim_bk_1"), shop), owns(token("sim_bk_2"), shop)]).toEqual([true, false])
        expect(owns(call("/reviews", { authorization: "Bearer a.b.c" }), shop)).toBe(true)
        expect(owns(call("/reviews", { authorization: "Bearer other" }), shop)).toBe(false)
    })

    it("keeps the tokens through a reset", async () => {
        const { bookingKeep: keep } = await build()
        const fresh = mock<BookingStore>({ tokens: [] })

        keep(mock<BookingStore>({ tokens: [{ jwt: "t", expiresAt: "" }] }), fresh)

        expect(fresh.tokens).toMatchObject([{ jwt: "t" }])
    })
})
