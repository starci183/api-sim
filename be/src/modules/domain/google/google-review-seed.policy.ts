import { numberFrom } from "@modules/platform/primitives"
import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { GoogleHeldLocation, GoogleLocation, GoogleReview } from "./google.contracts"
import { GOOGLE_LOCATION_ID, GOOGLE_SAMPLE_SHOP } from "./google.templates"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type OldReviews = NonNullable<Exclude<Opening["content"], "sample">["reviews"]>

const LOCATION_DIGITS = 19
const REVIEW_DIGITS = 20
const DAY_MS = 86_400_000

const text = (key: string): string => GOOGLE_MESSAGES.vi[key] ?? ""

/** The reviews of the sample shop: the days say how long ago, and a reply comes a day after its review. */
const SAMPLES = [
    {
        id: "sim_review_lamp",
        profileId: "p-binh",
        name: SEED_NAMES["p-binh"],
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
        name: SEED_NAMES["p-chi"],
        days: 3,
        stars: 2,
        comment: "seed.reviewCrack",
    },
] as const

/** The shop of the first sample account, with reviews of every kind an app has to show. */
export const googleSeedLocation = (now: Date): GoogleHeldLocation => {
    const ago = (days: number): string => new Date(now.getTime() - days * DAY_MS).toISOString()
    return {
        id: GOOGLE_LOCATION_ID,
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

/** The reviews a loaded file tells of, oldest first. No two share a time, so newest first has no ties. */
const oldReviews = (shopId: string, told: OldReviews): Array<GoogleReview> => {
    let latest = 0
    return told.map(({ personId, name, stars, text: comment, at, reply }, index) => {
        latest = Math.max(Date.parse(at), latest + 1)
        const left = new Date(latest).toISOString()
        return {
            id: `old_${numberFrom(REVIEW_DIGITS, "google-review", shopId, String(index))}`,
            profileId: personId,
            displayName: name,
            isAnonymous: name === "",
            stars,
            comment,
            created: left,
            updated: left,
            reply: reply && { comment: reply.text, updated: reply.at },
        }
    })
}

/** The location of a shop that is not the sample; it belongs to whoever signs in at the shop's app. */
export const googleShopLocation = (
    shop: Opening["shop"],
    place: Opening["place"],
    reviews: OldReviews,
): GoogleLocation => ({
    id:
        shop.id === GOOGLE_SAMPLE_SHOP
            ? GOOGLE_LOCATION_ID
            : `1${numberFrom(LOCATION_DIGITS, "google-location", shop.id)}`,
    profileId: null,
    title: place?.name ?? shop.name,
    phone: "",
    street: "",
    city: "",
    reviews: oldReviews(shop.id, reviews),
})
