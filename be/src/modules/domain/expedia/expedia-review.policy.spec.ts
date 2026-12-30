import { Test } from "@nestjs/testing"
import { memberOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { canRespond } from "./expedia-review.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.review.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => canRespond }],
    }).compile()
    return moduleRef.get<typeof canRespond>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

const review = (status: "PENDING" | "APPROVED", response: "SUBMITTED" | "REJECTED" | null) => ({
    id: "r",
    reservationId: "1",
    createdAt: "",
    updatedAt: "",
    status,
    title: "",
    body: "",
    rating: 5,
    response: response === null ? null : { body: "", locale: "vi-VN", status: response, createdAt: "", updatedAt: "" },
})

describe("the reviews of a property", () => {
    it("may be answered once approved, and again only after a rejection", async () => {
        const may = await subject()

        const answers = [
            may(review("PENDING", null)),
            may(review("APPROVED", null)),
            may(review("APPROVED", "SUBMITTED")),
            may(review("APPROVED", "REJECTED")),
        ]

        expect(answers).toEqual([false, true, false, true])
    })

    it("announces a submitted review without a review id", async () => {
        const sim = await build()

        await sim.act("review", { reservationId: "2187114001", rating: 5, title: "a", text: "b" })

        const [sent] = sim.received
        const body: unknown = await new Response(sent?.body).json()
        expect(memberOf(body, "event_name")).toBe("GuestReviewSubmitted")
        expect(memberOf(body, "payload", "review_id")).toBeUndefined()
        await expect(sim.act("approve-review", { reviewId: "none" })).rejects.toMatchObject({ code: "EXPEDIA_MISSING" })
    })
})
