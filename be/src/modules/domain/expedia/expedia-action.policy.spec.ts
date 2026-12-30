import { Test } from "@nestjs/testing"
import { EXPEDIA_RESERVATION, memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { EXPEDIA_ACTIONS } from "./expedia-action.policy"
import { EXPEDIA_SAMPLE_REVIEWS } from "./expedia-seed.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.action.policy")

/** The second sample stay, which is over and not reviewed yet. */
const PAST = "2187114001"

const bodyOf = async (raw: string | undefined): Promise<unknown> => {
    const body: unknown = await new Response(raw).json()
    return body
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("what the traveler, Expedia and the property do", () => {
    it("names every action once", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => EXPEDIA_ACTIONS }],
        }).compile()

        const names = moduleRef.get<typeof EXPEDIA_ACTIONS>(SUBJECT).map(({ name }) => name)

        expect(new Set(names).size).toBe(11)
    })

    it("books, modifies and cancels, and each sends a reservation notification with a new token", async () => {
        const sim = await build()

        const booked = await sim.act("book", { profileId: "p-an", nights: 2 })
        const reservationId = textOf(booked.result, "id")
        await sim.act("modify", { reservationId, nights: 3 })
        await sim.act("cancel", { reservationId })

        const bodies = await Promise.all(sim.received.map(({ body }) => bodyOf(body)))
        const notices = bodies.filter((body) => memberOf(body, "event_name") === "ReservationNotificationEvent")
        expect(notices.map((body) => memberOf(body, "payload", "action_type"))).toEqual([
            "BOOKED",
            "MODIFIED",
            "CANCELLED",
        ])
        expect(new Set(notices.map((body) => memberOf(body, "payload", "confirmation_token"))).size).toBe(3)
    })

    it("refuses to act on a cancelled reservation and on a wrong body", async () => {
        const sim = await build()
        await sim.act("cancel", { reservationId: EXPEDIA_RESERVATION })

        await expect(sim.act("modify", { reservationId: EXPEDIA_RESERVATION })).rejects.toMatchObject({
            code: "EXPEDIA_NOT_ALLOWED",
        })
        await expect(sim.act("cancel", {})).rejects.toMatchObject({ code: "EXPEDIA_INPUT_INVALID" })
        await expect(sim.act("book", { profileId: "nobody" })).rejects.toMatchObject({ code: "EXPEDIA_MISSING" })
    })

    it("confirms and marks a check-in for the person at the desk", async () => {
        const sim = await build()

        const confirmed = await sim.act("confirm", { reservationId: EXPEDIA_RESERVATION })
        const arrived = await sim.act("check-in", { reservationId: EXPEDIA_RESERVATION })

        expect(memberOf(confirmed.result, "confirmationCode")).toBe("SIM114000")
        expect(memberOf(arrived.result, "checkedInAt")).toBe("2026-01-15T03:00:00.000Z")
    })

    it("asks for a waiver only of an Expedia Collect reservation", async () => {
        const sim = await build()

        const asked = await sim.act("request-waiver", { reservationId: EXPEDIA_RESERVATION })

        expect(asked.deliveryIds).toHaveLength(1)
        await expect(sim.act("request-waiver", { reservationId: "2187114005" })).rejects.toMatchObject({
            code: "EXPEDIA_NOT_ALLOWED",
        })
    })
})

describe("what is said and reviewed", () => {
    it("writes a message and moderates what the property writes", async () => {
        const sim = await build()

        const sent = await sim.act("message", {
            reservationId: EXPEDIA_RESERVATION,
            text: "Welcome",
            sender: "property",
        })
        await sim.forward(3000)

        expect(memberOf(sent.result, "fromRole")).toBe("SUPPLIER")
        const bodies = await Promise.all(sim.received.map(({ body }) => bodyOf(body)))
        expect(bodies.map((body) => memberOf(body, "event_name"))).toEqual([
            "MessageReceived",
            "MessageAttributesUpdated",
        ])
    })

    it("takes a review of a finished stay through approval and the answer through moderation", async () => {
        const sim = await build()

        const reviewed = await sim.act("review", { reservationId: PAST, rating: 5, title: "Fine", text: "Fine." })
        const reviewId = textOf(reviewed.result, "id")
        await sim.act("approve-review", { reviewId })
        await sim.act("respond", { reviewId, text: "Thank you" })
        const moderated = await sim.act("moderate-response", { reviewId, decision: "reject" })

        expect(memberOf(moderated.result, "response", "status")).toBe("REJECTED")
        await expect(sim.act("approve-review", { reviewId })).rejects.toMatchObject({ code: "EXPEDIA_NOT_ALLOWED" })
        await expect(
            sim.act("review", { reservationId: EXPEDIA_RESERVATION, rating: 5, title: "a", text: "b" }),
        ).rejects.toMatchObject({ code: "EXPEDIA_NOT_ALLOWED" })
        await expect(
            sim.act("moderate-response", { reviewId: EXPEDIA_SAMPLE_REVIEWS.open, decision: "approve" }),
        ).rejects.toMatchObject({ code: "EXPEDIA_NOT_ALLOWED" })
    })

    it("has an example for each action that the sample property accepts", async () => {
        const sim = await build()
        const examples = EXPEDIA_ACTIONS.filter(({ name }) => !["cancel", "request-waiver"].includes(name))

        const run: Array<string> = []
        for (const { name, example } of examples) {
            await sim.act(name, example)
            run.push(name)
        }

        expect(run).toHaveLength(examples.length)
    })
})
