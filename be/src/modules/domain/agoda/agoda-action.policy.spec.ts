import { Test } from "@nestjs/testing"
import { memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.action.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("what a person does at Agoda", () => {
    it("books, changes, cancels and acknowledges a booking", async () => {
        const sim = await build()

        const booked = await sim.act("book", { profileId: "p-an", arrival: "2026-03-01", nights: 2 })
        const bookingId = String(memberOf(booked.result, "id"))
        expect(booked.result).toMatchObject({ status: "ConfirmBooking", departure: "2026-03-03", adults: 2 })

        const changed = await sim.act("change", { bookingId, nights: 3 })
        expect(changed.result).toMatchObject({ status: "AmendBooking", departure: "2026-03-04" })

        const acknowledged = await sim.act("acknowledge", { bookingId })
        const cancelled = await sim.act("cancel", { bookingId })

        expect(acknowledged.result).toMatchObject({ acknowledge: 1 })
        expect(cancelled.result).toMatchObject({ status: "CancelBooking" })
        await sim.close()
    })

    it("keeps what a person of the hotel writes in the thread, and pushes nothing", async () => {
        const sim = await build()

        const written = await sim.act("messages", { bookingId: "800900100", text: "Yes", sender: "property" })

        expect(written.deliveryIds).toEqual([])
        expect(sim.state).toMatchObject({
            conversations: [{ unread: { property: 0, guest: 1 }, messages: [{}, { sender: "property" }] }],
        })
        await sim.close()
    })

    it.each([
        ["book", { profileId: "nobody" }, "There is no such profile."],
        ["cancel", { bookingId: "1" }, "There is no booking with this id."],
        [
            "messages",
            { bookingId: "800900100" },
            'Send {"bookingId": text, "text": text, "sender"?: guest|agoda|property}.',
        ],
    ])("refuses %s when the input is wrong", async (name, input, message) => {
        const sim = await build()

        const refusal = sim.act(name, input)
        await expect(refusal).rejects.toHaveProperty(
            "code",
            expect.stringMatching(/^(AGODA_BOOKING_MISSING|AGODA_INPUT_INVALID|AGODA_PROFILE_MISSING)$/),
        )
        await expect(refusal).rejects.toHaveProperty("params", { message })
        await sim.close()
    })
})
