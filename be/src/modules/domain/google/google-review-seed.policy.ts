import type { GoogleLocation, GoogleReview } from "./google.contracts"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const DAY_MS = 86_400_000

const text = (key: string): string => GOOGLE_MESSAGES.vi[key] ?? ""

/** The reviews of the sample shop: the days say how long ago, and a reply comes a day after its review. */
const SAMPLES = [
    {
        id: "sim_review_lamp",
        profileId: "p-binh",
        name: "Tran Van Binh",
        days: 40,
        stars: 5,
        comment: "seed.reviewLamp",
        reply: "seed.reviewLampReply",
    },
    { id: "sim_review_stars", profileId: null, name: text("seed.customerKhanh"), days: 26, stars: 4 },
    {
        id: "sim_review_late",
        profileId: null,
        name: text("seed.customerLan"),
        days: 17,
        stars: 1,
        comment: "seed.reviewLate",
        reply: "seed.reviewLateReply",
    },
    // Google shows no name for a customer who hides it
    { id: "sim_review_parking", profileId: null, name: "", days: 9, stars: 3, comment: "seed.reviewParking" },
    {
        id: "sim_review_crack",
        profileId: "p-chi",
        name: "Le Minh Chi",
        days: 3,
        stars: 2,
        comment: "seed.reviewCrack",
    },
] as const

/** The shop of the first sample account, with reviews of every kind an app has to show. */
export const googleSeedLocation = (now: Date): GoogleLocation => {
    const ago = (days: number): string => new Date(now.getTime() - days * DAY_MS).toISOString()
    return {
        id: "10000000000000000001",
        profileId: "p-an",
        title: text("seed.shop"),
        phone: "+84 900 000 001",
        street: text("seed.shopStreet"),
        city: text("seed.shopCity"),
        reviews: SAMPLES.map((sample): GoogleReview => ({
            id: sample.id,
            profileId: sample.profileId,
            displayName: sample.name,
            isAnonymous: sample.name === "",
            stars: sample.stars,
            comment: "comment" in sample ? text(sample.comment) : "",
            created: ago(sample.days),
            updated: ago(sample.days),
            reply: "reply" in sample ? { comment: text(sample.reply), updated: ago(sample.days - 1) } : null,
        })),
    }
}
