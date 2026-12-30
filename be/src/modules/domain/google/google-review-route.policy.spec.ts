import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { googleSignedIn } from "@tests/fixtures/builders/google.builder"
import {
    createSimulationHarness,
    simulationProviders,
    type HarnessAnswer,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { businessAccountOf } from "./google-business.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.review.route.policy")
const MANAGE = "https://www.googleapis.com/auth/business.manage"
const HEADERS = { authorization: "Bearer ya29.an" }
const LOCATION_ID = "10000000000000000001"
const LOCATION = `/v4/accounts/${businessAccountOf("p-an")}/locations/${LOCATION_ID}`
const REVIEWS = `${LOCATION}/reviews`
const NEWEST = ["sim_review_crack", "sim_review_parking", "sim_review_late", "sim_review_stars", "sim_review_lamp"]
const MINUTE = 60_000
const TEXTS = GOOGLE_MESSAGES.vi
const LAMP_REPLY = TEXTS["seed.reviewLampReply"]
/** One Vietnamese letter that takes three bytes. */
const THREE_BYTES = Array.from(TEXTS["seed.reviewLate"] ?? "").find((letter) => Buffer.byteLength(letter) === 3) ?? ""

/** The reviews API on the harness, with An signed in. */
const build = async (scopes: ReadonlyArray<string> = [MANAGE]) => {
    const vendor = googleSignedIn(scopes)
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const list = async (sim: SimulationHarness, query: Record<string, string> = {}) =>
    (await sim.call("GET", REVIEWS, { headers: HEADERS, query })).json

/** The review ids of a list answer, in order. */
const idsOf = (answer: unknown): ReadonlyArray<unknown> => {
    const reviews = at(answer, "reviews")
    return Array.isArray(reviews) ? reviews.map((review) => at(review, "reviewId")) : []
}

const reply = (sim: SimulationHarness, reviewId: string, comment: unknown) =>
    sim.call("PUT", `${REVIEWS}/${reviewId}/reply`, { headers: HEADERS, json: { comment } })

const leave = (sim: SimulationHarness, profileId: string, stars: number, comment?: string) =>
    sim.act("reviews", { locationId: LOCATION_ID, profileId, stars, ...(comment === undefined ? {} : { comment }) })

const refused = (answer: HarnessAnswer) => [answer.status, at(answer.json, "error", "status")]

afterEach(stopSimulations)

describe("the list of reviews an app polls", () => {
    it("gives them newest first with the mean and the count, in Google's fields", async () => {
        const sim = await build()

        const answer = await list(sim, { pageSize: "50", orderBy: "updateTime desc" })

        expect(idsOf(answer)).toEqual(NEWEST)
        expect(answer).toMatchObject({ averageRating: 3, totalReviewCount: 5 })
        expect(at(answer, "nextPageToken")).toBeUndefined()
        expect(at(answer, "reviews", 2)).toEqual({
            name: `${REVIEWS.slice("/v4/".length)}/sim_review_late`,
            reviewId: "sim_review_late",
            reviewer: { displayName: TEXTS["seed.customerLan"] },
            starRating: "ONE",
            comment: TEXTS["seed.reviewLate"],
            createTime: "2025-12-29T03:00:00.000Z",
            updateTime: "2025-12-29T03:00:00.000Z",
            reviewReply: {
                comment: TEXTS["seed.reviewLateReply"],
                updateTime: "2025-12-30T03:00:00.000Z",
                reviewReplyState: "APPROVED",
            },
        })
        expect(at(answer, "reviews", 1, "reviewer")).toEqual({ isAnonymous: true })
        expect(at(answer, "reviews", 3)).not.toHaveProperty("comment")
        await sim.close()
    })

    it("neither repeats nor hides a review when a new one arrives between two pages", async () => {
        const sim = await build()
        const first = await list(sim, { pageSize: "2" })

        await leave(sim, "p-dung", 1, "Late")
        const second = await list(sim, { pageSize: "2", pageToken: String(at(first, "nextPageToken")) })
        const third = await list(sim, { pageSize: "2", pageToken: String(at(second, "nextPageToken")) })

        expect([first, second, third].flatMap(idsOf)).toEqual(NEWEST)
        expect(at(third, "nextPageToken")).toBeUndefined()
        expect(at(await list(sim, { pageSize: "2" }), "reviews", 0, "comment")).toBe("Late")
        await sim.close()
    })

    it("goes on after the review a page ended with, even when that one is gone", async () => {
        const sim = await build()
        const first = await list(sim, { pageSize: "1" })

        await sim.act("reviews-delete", { locationId: LOCATION_ID, profileId: "p-chi" })
        const second = await list(sim, { pageSize: "1", pageToken: String(at(first, "nextPageToken")) })

        expect([idsOf(first), idsOf(second)]).toEqual([["sim_review_crack"], ["sim_review_parking"]])
        await sim.close()
    })
})

describe("the order of the list and its limits", () => {
    it("sorts by stars both ways, equal stars newest first", async () => {
        const sim = await build()
        await leave(sim, "p-dung", 1)

        const up = await list(sim, { orderBy: "rating" })
        const down = await list(sim, { orderBy: "rating desc", pageSize: "2" })

        expect(at(up, "averageRating")).toBe(16 / 6)
        expect(at(up, "reviews", 0, "reviewer")).toEqual({ displayName: SEED_NAMES["p-dung"] })
        expect(idsOf(up).slice(1)).toEqual([
            "sim_review_late",
            "sim_review_crack",
            "sim_review_parking",
            "sim_review_stars",
            "sim_review_lamp",
        ])
        expect(idsOf(down)).toEqual(["sim_review_lamp", "sim_review_stars"])
        await sim.close()
    })

    it("refuses an unknown order, a size that is none and a token of another list", async () => {
        const sim = await build()
        const token = String(at(await list(sim, { pageSize: "1" }), "nextPageToken"))

        const answers = [
            await list(sim, { orderBy: "updateTime" }),
            await list(sim, { pageSize: "-1" }),
            await list(sim, { pageToken: "nonsense" }),
            await list(sim, { pageToken: token, orderBy: "rating" }),
        ]

        expect(answers.map((answer) => at(answer, "error", "status"))).toEqual(
            Array.from({ length: 4 }, () => "INVALID_ARGUMENT"),
        )
        await sim.close()
    })

    it("answers an empty object for a location nobody reviewed", async () => {
        const sim = await build()
        const locations = at(sim.state, "locations", 0)
        if (isRecord(locations)) locations.reviews = []

        await expect(list(sim)).resolves.toEqual({})
        await sim.close()
    })
})

describe("a customer who changes their mind", () => {
    it("moves updateTime and the place in the list, and keeps the id, createTime and the reply", async () => {
        const sim = await build()
        await sim.forward(MINUTE)

        await leave(sim, "p-binh", 2, "The lamp broke")

        const answer = await list(sim)
        expect(idsOf(answer)[0]).toBe("sim_review_lamp")
        expect(at(answer, "reviews", 0)).toMatchObject({
            starRating: "TWO",
            comment: "The lamp broke",
            createTime: "2025-12-06T03:00:00.000Z",
            updateTime: "2026-01-15T03:01:00.000Z",
            reviewReply: { updateTime: "2025-12-07T03:00:00.000Z" },
        })
        expect(at(answer, "totalReviewCount")).toBe(5)
        await sim.close()
    })
})

describe("the reply of the business", () => {
    it("is written, shown and replaced, and leaves updateTime of the review alone", async () => {
        const sim = await build()
        await sim.forward(MINUTE)

        const first = await reply(sim, "sim_review_crack", "We are sorry.")
        await sim.forward(MINUTE)
        const second = await reply(sim, "sim_review_crack", "We will replace it.")

        expect([first.status, first.json]).toEqual([
            200,
            { comment: "We are sorry.", updateTime: "2026-01-15T03:01:00.000Z" },
        ])
        expect(second.status).toBe(200)
        expect(at(await list(sim), "reviews", 0)).toMatchObject({
            reviewId: "sim_review_crack",
            updateTime: "2026-01-12T03:00:00.000Z",
            reviewReply: {
                comment: "We will replace it.",
                updateTime: "2026-01-15T03:02:00.000Z",
                reviewReplyState: "APPROVED",
            },
        })
        expect(at(sim.state, "locations", 0, "reviews", 4, "reply", "comment")).toBe("We will replace it.")
        await sim.close()
    })

    it("counts its 4096 in bytes, so Vietnamese words reach it sooner", async () => {
        const sim = await build()
        const letters = THREE_BYTES.repeat(1365)

        const most = await reply(sim, "sim_review_crack", `${letters}a`)
        const over = await reply(sim, "sim_review_crack", `${letters}ab`)

        expect(most.status).toBe(200)
        expect(refused(over)).toEqual([400, "INVALID_ARGUMENT"])
        expect(at(sim.state, "locations", 0, "reviews", 4, "reply", "comment")).toBe(`${letters}a`)
        await sim.close()
    })

    it("refuses a reply without words", async () => {
        const sim = await build()

        expect(refused(await reply(sim, "sim_review_crack", "  "))).toEqual([400, "INVALID_ARGUMENT"])
        expect(refused(await reply(sim, "sim_review_crack", undefined))).toEqual([400, "INVALID_ARGUMENT"])
        await sim.close()
    })

    it("answers 404 for a review its customer deleted", async () => {
        const sim = await build()
        await sim.act("reviews-delete", { locationId: LOCATION_ID, profileId: "p-chi" })

        const read = await sim.call("GET", `${REVIEWS}/sim_review_crack`, { headers: HEADERS })

        expect(refused(await reply(sim, "sim_review_crack", "Hello"))).toEqual([404, "NOT_FOUND"])
        expect(refused(read)).toEqual([404, "NOT_FOUND"])
        expect(await list(sim)).toMatchObject({ totalReviewCount: 4 })
        await sim.close()
    })

    it("is deleted once", async () => {
        const sim = await build()
        const path = `${REVIEWS}/sim_review_lamp/reply`

        const gone = await sim.call("DELETE", path, { headers: HEADERS })
        const again = await sim.call("DELETE", path, { headers: HEADERS })
        const read = await sim.call("GET", `${REVIEWS}/sim_review_lamp`, { headers: HEADERS })

        expect([gone.status, gone.json]).toEqual([200, {}])
        expect(refused(again)).toEqual([404, "NOT_FOUND"])
        expect(read.json).not.toHaveProperty("reviewReply")
        await sim.close()
    })
})

describe("one review and the reviews of several locations", () => {
    it("reads one review, without the state of its reply", async () => {
        const sim = await build()

        const answer = await sim.call("GET", `${REVIEWS}/sim_review_lamp`, { headers: HEADERS })

        expect(answer.json).toMatchObject({ reviewId: "sim_review_lamp", starRating: "FIVE" })
        expect(at(answer.json, "reviewReply")).toEqual({
            comment: LAMP_REPLY,
            updateTime: "2025-12-07T03:00:00.000Z",
        })
        await sim.close()
    })

    it("pages through the named locations and may leave out reviews without words", async () => {
        const sim = await build()
        const path = `${LOCATION.slice(0, LOCATION.lastIndexOf("/"))}:batchGetReviews`
        const name = LOCATION.slice("/v4/".length)
        const ask = async (more: Record<string, unknown>) =>
            (await sim.call("POST", path, { headers: HEADERS, json: { locationNames: [name], ...more } })).json

        const first = await ask({ pageSize: 3 })
        const second = await ask({ pageSize: 3, pageToken: at(first, "nextPageToken") })
        const worded = await ask({ ignoreRatingOnlyReviews: true })

        const ids = [first, second].flatMap((page) =>
            [0, 1, 2].map((index) => at(page, "locationReviews", index, "review", "reviewId")),
        )
        expect(ids).toEqual([...NEWEST, undefined])
        expect(at(first, "locationReviews", 0, "name")).toBe(name)
        expect(at(worded, "locationReviews")).toHaveLength(4)
        await sim.close()
    })

    it("refuses a batch without locations and one with a location that is not the caller's", async () => {
        const sim = await build()
        const path = `${LOCATION.slice(0, LOCATION.lastIndexOf("/"))}:batchGetReviews`
        const ask = async (json: unknown) => refused(await sim.call("POST", path, { headers: HEADERS, json }))

        await expect(ask({ locationNames: [] })).resolves.toEqual([400, "INVALID_ARGUMENT"])
        await expect(ask({ locationNames: ["accounts/1/locations/2"] })).resolves.toEqual([403, "PERMISSION_DENIED"])
        await expect(ask({ locationNames: [`${LOCATION.slice("/v4/".length)}9`] })).resolves.toEqual([
            403,
            "PERMISSION_DENIED",
        ])
        await sim.close()
    })
})

describe("who may read the reviews", () => {
    it("takes the old scope for reviews too, and answers 403 without one and 401 without a token", async () => {
        const old = await build(["https://www.googleapis.com/auth/plus.business.manage"])
        const other = await build(["https://www.googleapis.com/auth/drive"])

        const served = await old.call("GET", REVIEWS, { headers: HEADERS })
        const lacking = await other.call("GET", REVIEWS, { headers: HEADERS })
        const nobody = await other.call("GET", REVIEWS)

        expect([served.status, lacking.status, nobody.status]).toEqual([200, 403, 401])
        expect(nobody.json).toEqual({
            error: { code: 401, message: "Invalid authentication credentials.", status: "UNAUTHENTICATED" },
        })
        await old.close()
        await other.close()
    })

    it("refuses the account of somebody else and a location that is not the caller's", async () => {
        const sim = await build()
        const get = async (path: string) => refused(await sim.call("GET", path, { headers: HEADERS }))

        await expect(get(REVIEWS.replace(businessAccountOf("p-an"), businessAccountOf("p-binh")))).resolves.toEqual([
            403,
            "PERMISSION_DENIED",
        ])
        await expect(get(REVIEWS.replace(LOCATION_ID, "2"))).resolves.toEqual([403, "PERMISSION_DENIED"])
        await sim.close()
    })
})

describe("two owners side by side", () => {
    it("shows each token its own locations only", async () => {
        const sim = await build()
        const locations = at(sim.state, "locations")
        const first = at(locations, 0)
        if (Array.isArray(locations) && isRecord(first)) locations.push({ ...first, id: "2", profileId: "p-binh" })

        const answers = [
            await sim.call("GET", REVIEWS.replace(LOCATION_ID, "2"), { headers: HEADERS }),
            await sim.call("GET", "/v1/locations/2", { headers: HEADERS, query: { readMask: "name" } }),
        ]
        const list = await sim.call("GET", "/v1/accounts/-/locations", {
            headers: HEADERS,
            query: { readMask: "name" },
        })

        expect(answers.map(refused)).toEqual([
            [403, "PERMISSION_DENIED"],
            [403, "PERMISSION_DENIED"],
        ])
        expect(list.json).toEqual({ locations: [{ name: `locations/${LOCATION_ID}` }] })
        await sim.close()
    })
})

describe("the reviews in the fault modes", () => {
    it("writes the reply and still answers 500, in the form of these APIs", async () => {
        const sim = await build()
        await sim.setMode("error", { errorKind: "after", times: 1 })

        const failed = await reply(sim, "sim_review_crack", "We are sorry.")

        expect([failed.status, failed.json]).toEqual([
            500,
            { error: { code: 500, message: "Internal error", status: "INTERNAL" } },
        ])
        expect(at(await list(sim), "reviews", 0, "reviewReply", "comment")).toBe("We are sorry.")
        await sim.close()
    })

    it("refuses the token in mode expired", async () => {
        const sim = await build()
        await sim.setMode("expired")

        expect(refused(await sim.call("GET", REVIEWS, { headers: HEADERS }))).toEqual([401, "UNAUTHENTICATED"])
        await sim.close()
    })
})
