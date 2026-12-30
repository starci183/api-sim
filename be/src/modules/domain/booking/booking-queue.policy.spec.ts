import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { asApp, memberOf } from "@tests/fixtures/builders/booking.builder"

const SUBJECT: unique symbol = Symbol("booking-queue.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the queue of the latest messages", () => {
    it("holds a guest message until the app removes it", async () => {
        const sim = await bookingSim()
        await sim.act("messages", { reservationId: "4100200300", text: "Is there parking?" })
        const call = await asApp(sim)
        const path = "/messaging/messages/latest"

        const two = await call("GET", path)
        await call("PUT", "/messaging/messages", { query: { number_of_messages: "1" } })
        const one = await call("GET", path)
        const bad = await call("PUT", "/messaging/messages")

        expect(memberOf(two.json, "data", "number_of_messages")).toBe(2)
        expect(memberOf(one.json, "data", "messages", 0, "content")).toBe("Is there parking?")
        expect(memberOf(one.json, "data", "number_of_messages")).toBe(1)
        expect(bad.status).toBe(400)
        await sim.close()
    })
})
