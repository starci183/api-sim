import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleRefused } from "./google-input.policy"
import { GOOGLE_REVIEW_ACTIONS } from "./google-review-action.policy"
import { googleSeed } from "./google-seed.policy"

const SUBJECT: unique symbol = Symbol("google.review.action.policy")

/** The actions under test. */
interface Subject {
    readonly GOOGLE_REVIEW_ACTIONS: typeof GOOGLE_REVIEW_ACTIONS
}

/** The actions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ GOOGLE_REVIEW_ACTIONS }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const DUNG = { id: "p-dung", name: "Pham Quoc Dung", email: "dung@example.test", phone: "84900000004", color: "orange" }
const EM = { id: "p-em", name: "Vo Hong Em", email: "em@example.test", phone: "84900000005", color: "pink" }
const locationId = "10000000000000000001"

const contextOf = () => {
    const state = googleSeed(new Date(NOW))
    const context = mock<SimulationContext<GoogleState>>({ state, profiles: [DUNG, EM] })
    context.now.mockReturnValue(new Date(NOW))
    context.randomHex.mockReturnValueOnce("a1").mockReturnValue("b2")
    return context
}

const actionOf = (subject: Subject, name: string) => {
    const action = subject.GOOGLE_REVIEW_ACTIONS.find((candidate) => candidate.name === name)
    if (!action) throw googleRefused(`there is no action ${name}`)
    return action
}

const refusal = (words: string, code = "GOOGLE_INPUT_INVALID") => ({ code, params: { message: new RegExp(words) } })

describe("the review a customer leaves", () => {
    it("is one per person and location: a second one replaces the first", async () => {
        const subject = await build()
        const context = contextOf()
        const leave = actionOf(subject, "reviews")

        const first = await leave.run({ locationId, profileId: "p-dung", stars: 1, comment: " Slow " }, context)
        const second = await leave.run({ locationId, profileId: "p-dung", stars: 4 }, context)

        expect(first.deliveryIds).toEqual([])
        expect(first.result).toMatchObject({ reviewId: "sim_a1", starRating: "ONE", comment: "Slow" })
        expect(second.result).toMatchObject({ reviewId: "sim_a1", starRating: "FOUR" })
        expect(context.state.locations[0]?.reviews).toHaveLength(6)
        expect(context.state.locations[0]?.reviews[5]).toEqual({
            id: "sim_a1",
            profileId: "p-dung",
            displayName: "Pham Quoc Dung",
            isAnonymous: false,
            stars: 4,
            comment: "",
            created: NOW,
            updated: "2026-01-15T03:00:00.001Z",
            reply: null,
        })
    })

    it("gives two reviews of one instant different times, and none to a change of nothing", async () => {
        const subject = await build()
        const context = contextOf()
        const leave = actionOf(subject, "reviews")

        await leave.run({ locationId, profileId: "p-dung", stars: 3 }, context)
        await leave.run({ locationId, profileId: "p-em", stars: 3 }, context)
        await leave.run({ locationId, profileId: "p-dung", stars: 3 }, context)

        expect(context.state.locations[0]?.reviews.slice(5).map((review) => review.updated)).toEqual([
            NOW,
            "2026-01-15T03:00:00.001Z",
        ])
    })

    it("is another review when asked for a new one, with nothing of the first and no answer", async () => {
        const subject = await build()
        const context = contextOf()
        const leave = actionOf(subject, "reviews")
        const words = { locationId, profileId: "p-dung", stars: 5, comment: "Lovely" }

        await leave.run(words, context)
        const again = await leave.run({ ...words, isNew: true }, context)

        expect(again.result).toMatchObject({ reviewId: "sim_b2", comment: "Lovely" })
        expect(context.state.locations[0]?.reviews).toHaveLength(6)
        expect(context.state.locations[0]?.reviews[5]).toMatchObject({ id: "sim_b2", reply: null })
    })

    it("refuses stars outside 1 to 5 and halves, an unknown place and an unknown person", async () => {
        const subject = await build()
        const context = contextOf()
        const leave = actionOf(subject, "reviews")
        const run = (change: Record<string, unknown>) =>
            Promise.resolve().then(() => leave.run({ locationId, profileId: "p-dung", stars: 3, ...change }, context))

        for (const stars of [0, 6, 2.5]) await expect(run({ stars })).rejects.toMatchObject(refusal("^Send "))
        await expect(run({ locationId: "9" })).rejects.toMatchObject(refusal("no location", "GOOGLE_LOCATION_MISSING"))
        await expect(run({ profileId: "p-no" })).rejects.toMatchObject(
            refusal("no such profile", "GOOGLE_PROFILE_MISSING"),
        )
        expect(context.state.locations[0]?.reviews).toHaveLength(5)
    })
})

describe("the review a customer takes back", () => {
    it("is gone, and a new one has a new id", async () => {
        const subject = await build()
        const context = contextOf()
        const leave = actionOf(subject, "reviews")
        const remove = actionOf(subject, "reviews-delete")
        const who = { locationId, profileId: "p-dung" }

        await leave.run({ ...who, stars: 1 }, context)
        const removed = await remove.run(who, context)
        const again = await leave.run({ ...who, stars: 5 }, context)

        expect(removed.result).toEqual({ reviewId: "sim_a1" })
        expect(again.result).toMatchObject({ reviewId: "sim_b2" })
        expect(context.state.locations[0]?.reviews).toHaveLength(6)
    })

    it("is refused when there is none", async () => {
        const subject = await build()
        const context = contextOf()
        const remove = actionOf(subject, "reviews-delete")

        await expect(
            Promise.resolve().then(() => remove.run({ locationId, profileId: "p-dung" }, context)),
        ).rejects.toMatchObject(refusal("no review", "GOOGLE_REVIEW_MISSING"))
        await expect(
            Promise.resolve().then(() => remove.run({ locationId: "9", profileId: "p-dung" }, context)),
        ).rejects.toMatchObject(refusal("no location", "GOOGLE_LOCATION_MISSING"))
    })
})
