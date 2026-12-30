import { mock } from "@starci/jest-preset"
import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { Test } from "@nestjs/testing"
import { bookingBearer, bookingRoute } from "./booking-auth.policy"

const SUBJECT: unique symbol = Symbol("booking-auth.policy")

const subject = { bookingBearer, bookingRoute }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

const context = mock<SimulationContext<BookingStore>>({
    now: () => new Date("2026-01-15T03:00:00.000Z"),
    state: mock<BookingStore>({ propertyId: 7, tokens: [{ jwt: "a.b.c", expiresAt: "2026-01-15T04:00:00.000Z" }] }),
})

const call = (authorization: string, property?: string) => {
    const params: Record<string, string> = property === undefined ? {} : { property }
    return mock<SimulationRequest>({ path: "/x", headers: { authorization }, params })
}

describe("the door of a Booking.com call", () => {
    it("lets a living token at its own property in, and no other", async () => {
        const { bookingRoute: route, bookingBearer: bearer } = await build()
        const { handle } = route("GET", "/x", () => ({ status: 200 }))
        const status = async (authorization: string, property?: string) =>
            (await handle(call(authorization, property), context)).status

        expect(bearer(call("Basic x"))).toBe("")
        expect(await status("Bearer a.b.c", "7")).toBe(200)
        expect(await status("Bearer a.b.d")).toBe(401)
        expect(await status("Bearer a.b.c", "8")).toBe(403)
    })
})
