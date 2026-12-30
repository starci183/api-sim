import { lodgingDress } from "@modules/domain/lodging"
import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { ExpediaReservation, ExpediaReview, ExpediaState, ExpediaThread } from "./expedia.contracts"
import { dayAfter, EXPEDIA_FIRST } from "./expedia-reservation.policy"
import { EXPEDIA_MESSAGES } from "./messages/expedia.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const HOUR_MS = 3_600_000
const NIGHTLY = 90

/** The ids of the sample reviews: one that waits, one unanswered, one whose answer waits. */
export const EXPEDIA_SAMPLE_REVIEWS = {
    pending: "5f0c1a2b3c4d5e6f70819201",
    open: "5f0c1a2b3c4d5e6f70819203",
    answered: "5f0c1a2b3c4d5e6f70819202",
} as const

const text = (key: string): string => EXPEDIA_MESSAGES.vi[key] ?? ""

/** What tells one sample stay from another. */
interface SampleStay extends Pick<ExpediaReservation, "profileId" | "businessModel"> {
    /** The day of arrival seen from today. */
    readonly offset: number
}

const NAMES: Readonly<Record<string, string>> = SEED_NAMES

/** One sample stay; `offset` is the day of arrival seen from today. */
const sampleStay = (now: Date, index: number, stay: SampleStay): ExpediaReservation => {
    const name = NAMES[stay.profileId] ?? stay.profileId
    const parts = name.split(" ")
    const at = new Date(now.getTime() + Math.min(stay.offset - 20, 0) * 24 * HOUR_MS - 2 * HOUR_MS).toISOString()
    const checkInDate = dayAfter(now, stay.offset)
    const id = String(EXPEDIA_FIRST.reservation + index)
    return {
        id,
        uuid: `00000000-0000-4000-8000-${id.padStart(12, "0")}`,
        createdAt: at,
        updatedAt: at,
        status: "BOOKED",
        businessModel: stay.businessModel,
        checkInDate,
        checkOutDate: dayAfter(checkInDate, 2),
        adultCount: 2,
        profileId: stay.profileId,
        firstName: parts.at(-1) ?? name,
        lastName: parts.slice(0, -1).join(" ") || name,
        email: `${stay.profileId}@example.test`,
        phone: "84900000000",
        nightly: NIGHTLY,
        currency: "USD",
        specialRequest: index === 0 ? text("seed.specialRequest") : null,
        confirmationToken: Buffer.from(id).toString("base64"),
        actionType: "BOOKED",
        confirmationCode: null,
        checkedInAt: null,
        isCardInvalid: false,
        reconciliation: null,
        waiverToken: null,
    }
}

const sampleStays = (now: Date): Array<ExpediaReservation> => [
    sampleStay(now, 0, { profileId: "p-an", businessModel: "EXPEDIA_COLLECT", offset: 10 }),
    sampleStay(now, 1, { profileId: "p-binh", businessModel: "EXPEDIA_COLLECT", offset: -5 }),
    sampleStay(now, 2, { profileId: "p-chi", businessModel: "EXPEDIA_COLLECT", offset: -8 }),
    sampleStay(now, 3, { profileId: "p-binh", businessModel: "HOTEL_COLLECT", offset: -12 }),
    sampleStay(now, 4, { profileId: "p-chi", businessModel: "EXPEDIA_COLLECT", offset: -16 }),
    sampleStay(now, 5, { profileId: "p-an", businessModel: "HOTEL_COLLECT", offset: 20 }),
]

const sampleReview = (
    now: Date,
    reservation: ExpediaReservation,
    review: Pick<ExpediaReview, "id" | "status" | "response">,
): ExpediaReview => {
    const at = new Date(now.getTime() - HOUR_MS).toISOString()
    return {
        ...review,
        reservationId: reservation.id,
        createdAt: at,
        updatedAt: at,
        title: text("seed.reviewTitle"),
        body: text("seed.reviewBody"),
        rating: 4,
    }
}

const sampleReviews = (now: Date, stays: ReadonlyArray<ExpediaReservation>): Array<ExpediaReview> => {
    const at = new Date(now.getTime() - HOUR_MS).toISOString()
    const answer = { body: text("example.response"), locale: "vi-VN", createdAt: at, updatedAt: at }
    const planned = [
        { stay: stays[2], review: { id: EXPEDIA_SAMPLE_REVIEWS.pending, status: "PENDING", response: null } },
        { stay: stays[3], review: { id: EXPEDIA_SAMPLE_REVIEWS.open, status: "APPROVED", response: null } },
        {
            stay: stays[4],
            review: {
                id: EXPEDIA_SAMPLE_REVIEWS.answered,
                status: "APPROVED",
                response: { ...answer, status: "SUBMITTED" },
            },
        },
    ] as const
    return planned.flatMap(({ stay, review }) => (stay ? [sampleReview(now, stay, review)] : []))
}

const sampleThread = (now: Date, reservation: ExpediaReservation): ExpediaThread => ({
    id: "11111111-1111-4111-8111-111111111111",
    reservationId: reservation.id,
    createdAt: reservation.createdAt,
    messages: [
        {
            id: "22222222-2222-4222-8222-222222222222",
            fromRole: "TRAVELER",
            type: "FREE_TEXT",
            body: text("seed.guestQuestion"),
            createdAt: new Date(now.getTime() - HOUR_MS).toISOString(),
            reviewStatus: "ACCEPTED",
        },
    ],
})

/** Shows the property as the shop's account at Expedia has it now: name, id, photo and address. */
export const expediaDress = (state: ExpediaState, _shop: Opening["shop"], place: Opening["place"]): void =>
    lodgingDress(state, place)

/** The data a shop starts with: a few stays, a question of a guest and three reviews in the sample, nothing from a file. */
export const expediaSeed = (now: Date, { shop, place, content }: Opening): ExpediaState => {
    const reservations = content === "sample" ? sampleStays(now) : []
    const [first] = reservations
    const state: ExpediaState = {
        propertyName: "",
        propertyId: "",
        propertyLogo: null,
        propertyAddress: "",
        reservations,
        threads: first ? [sampleThread(now, first)] : [],
        reviews: sampleReviews(now, reservations),
        callbacks: [],
        subscriptions: [],
        undelivered: [],
        tests: [],
        tokens: [],
    }
    expediaDress(state, shop, place)
    return state
}
