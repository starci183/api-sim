import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { asApp, memberOf, propertyOf } from "@tests/fixtures/builders/booking.builder"

const SUBJECT: unique symbol = Symbol("booking-review.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const setup = async () => {
    const sim = await bookingSim()
    const call = await asApp(sim)
    const base = `/review-api/properties/${propertyOf(sim)}`
    const written = String(memberOf(sim.state, "reviews", 0, "id"))
    const bare = String(memberOf(sim.state, "reviews", 1, "id"))
    return { sim, call, base, written, bare }
}

afterEach(stopSimulations)

describe("the Booking.com reviews", () => {
    it("pages with a cursor on the simulator's own address", async () => {
        const { sim, call, base } = await setup()

        const first = await call("GET", `${base}/reviews`, { query: { limit: "1" } })
        const next = new URL(String(memberOf(first.json, "meta", "next_page")))
        const second = await call("GET", `${next.pathname}${next.search}`)
        const after = new URL(String(memberOf(second.json, "meta", "next_page")))
        const none = await call("GET", `${after.pathname}${after.search}`)

        expect(next.origin).toBe(sim.origin)
        expect(memberOf(first.json, "data", "reviews", 0, "content", "language_code")).toBe("vi")
        expect(memberOf(second.json, "data", "reviews", 0, "content")).toBeNull()
        expect(memberOf(none.json, "data", "reviews")).toEqual([])
        await sim.close()
    })

    it("shows a reply only once Booking.com approved it", async () => {
        const { sim, call, base, written } = await setup()

        const replied = await call("POST", `${base}/reviews/${written}`, { json: { reply: "Thank you." } })
        const waiting = await call("GET", `${base}/reviews/${written}`)
        await sim.act("approve-reply", { reviewId: written })
        const shown = await call("GET", `${base}/reviews/${written}`)

        expect(replied.json).toMatchObject({ errors: [], warnings: [] })
        expect(memberOf(waiting.json, "data", "reply")).toBeUndefined()
        expect(memberOf(shown.json, "data", "reply", "text")).toBe("Thank you.")
        await sim.close()
    })

    it("refuses a reply on scores alone, an empty one and an unknown review", async () => {
        const { sim, call, base, written, bare } = await setup()

        const scores = await call("POST", `${base}/reviews/${bare}`, { json: { reply: "Thanks." } })
        const empty = await call("POST", `${base}/reviews/${written}`, { json: {} })
        const unknown = await call("GET", `${base}/reviews/nothing`)

        expect([scores.status, empty.status, unknown.status]).toEqual([400, 400, 404])
        await sim.close()
    })

    it("averages the scores", async () => {
        const { sim, call, base } = await setup()

        const answer = await call("GET", `${base}/score`)

        expect(memberOf(answer.json, "data", "scores", "review_score")).toEqual({ score: 8.5, review_count: 2 })
        expect(memberOf(answer.json, "data", "scores", "clean")).toEqual({ score: 8, review_count: 1 })
        await sim.close()
    })
})
