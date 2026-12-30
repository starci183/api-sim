import { Test } from "@nestjs/testing"
import { memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { postMessage } from "./expedia-chat.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.chat.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => postMessage }],
    }).compile()
    return moduleRef.get<typeof postMessage>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the thread of a reservation", () => {
    it("is made by the first message and announced", async () => {
        await subject()
        const sim = await build()

        const booked = await sim.act("book", { profileId: "p-an" })
        const reservationId = textOf(booked.result, "id")
        const sent = await sim.act("message", { reservationId, text: "Hi" })

        const bodies: Array<unknown> = await Promise.all(sim.received.map(({ body }) => new Response(body).json()))
        const events = bodies.map((body) => memberOf(body, "event_name"))
        expect(events).toContain("MessageThreadCreated")
        expect(memberOf(sent.result, "reviewStatus")).toBe("ACCEPTED")
    })

    it("accepts a message of the property after a moment", async () => {
        const sim = await build()

        await sim.act("message", { reservationId: "2187114000", text: "Hi", sender: "property" })
        await sim.forward(3000)

        expect(memberOf(sim.state, "threads", 0, "messages", 1, "reviewStatus")).toBe("ACCEPTED")
    })
})
