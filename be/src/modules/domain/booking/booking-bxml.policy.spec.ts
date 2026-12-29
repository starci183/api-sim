import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingToken } from "./booking.contracts"
import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { BOOKING_BXML_ROUTE } from "./booking-bxml.policy"
import { bookingSeed } from "./booking-seed.policy"

const SUBJECT: unique symbol = Symbol("booking-bxml.policy")

const subject = { BOOKING_BXML_ROUTE, bookingSeed }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Opening = Parameters<typeof bookingSeed>[1]

const NOW = new Date("2026-01-15T03:00:00.000Z")
const OPENING: Opening = {
    place: mock<NonNullable<Opening["place"]>>({ name: "Garden", fields: { propertyId: "1000001" } }),
    shop: mock<Opening["shop"]>({ id: "shop-a", name: "Garden" }),
    content: "sample",
    part: "shop",
}

describe("the B.XML pull of reservations", () => {
    it("writes the reservations up to the limit, and refuses a body it cannot read or another property", async () => {
        const { BOOKING_BXML_ROUTE: route, bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)
        state.tokens = [mock<BookingToken>({ jwt: "a.b.c", expiresAt: "2027-01-01T00:00:00.000Z" })]
        const context = mock<SimulationContext<BookingStore>>({ state, now: () => NOW })
        const call = (body: string) =>
            route.handle(
                mock<SimulationRequest>({
                    path: "/hotels/xml/reservations",
                    params: {},
                    headers: { authorization: "Bearer a.b.c" },
                    rawBody: Buffer.from(body),
                }),
                context,
            )

        const two = await call("<request><limit>2</limit></request>")
        const bad = await call("<!DOCTYPE a><a/>")
        const other = await call("<request><hotel_id>1</hotel_id></request>")

        expect(String(two.body).match(/<reservation>/g)).toHaveLength(2)
        expect([bad.status, other.status]).toEqual([400, 403])
    })
})
