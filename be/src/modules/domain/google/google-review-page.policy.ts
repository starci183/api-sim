import type { GoogleHeldLocation, GoogleReview } from "./google.contracts"
import { jsonText } from "./google-body.policy"
import { pageSizeOf } from "./google-business.policy"
import { sha256Url } from "./google-secret.policy"
import { googleReviewCursorSchema, type GoogleReviewCursor } from "./google-review.schema"

// guess: the largest page is published, the usual one only for the batch call
const REVIEW_PAGE = { usual: 50, most: 50 }

/** One review with the location it is about. */
export interface GooglePlacedReview {
    /** The location. */
    readonly location: GoogleHeldLocation
    /** The review. */
    readonly review: GoogleReview
}

/** What a list call asks for, as it was sent. */
export interface GoogleReviewWish {
    /** The size of the page. */
    readonly pageSize: string | null
    /** The token of the page before. */
    readonly pageToken: string | null
    /** The order. */
    readonly orderBy: string | null
}

/** One page of a review list. */
export interface GoogleReviewPage {
    /** The reviews, in order. */
    readonly entries: ReadonlyArray<GooglePlacedReview>
    /** The token of the next page; absent on the last. */
    readonly nextPageToken?: string
}

/** Why a call gets no page. */
export interface GoogleReviewPageFault {
    /** The sentence of the 400. */
    readonly fault: string
}

/** What a list is sorted by. */
type Place = Pick<GoogleReviewCursor, "stars" | "updated" | "key">

/** Below zero when the first comes first. */
type Order = (one: Place, two: Place) => number

const newestFirst: Order = (one, two) =>
    Date.parse(two.updated) - Date.parse(one.updated) || one.key.localeCompare(two.key)

/** The three orders Google takes, and none for the newest first; reviews of equal stars come newest first. */
const ORDERS: ReadonlyMap<string, Order> = new Map([
    ["", newestFirst],
    ["updateTime desc", newestFirst],
    ["rating", (one, two) => one.stars - two.stars || newestFirst(one, two)],
    ["rating desc", (one, two) => two.stars - one.stars || newestFirst(one, two)],
])

const placeOf = ({ location, review }: GooglePlacedReview): Place => ({
    stars: review.stars,
    updated: review.updated,
    key: `${location.id}/${review.id}`,
})

/** The review a token stands at, or null when the token belongs to another list or to none. */
const cursorOf = (token: string, list: string): GoogleReviewCursor | null => {
    const cursor = jsonText(Buffer.from(token, "base64url").toString("utf8"), googleReviewCursorSchema)
    return cursor?.list === list ? cursor : null
}

/**
 * The page a call asks for, or why there is none. A token names the last review given and not a count of rows, so a review
 * that arrives between two pages neither repeats one nor hides one.
 */
export const reviewPage = (
    reviews: ReadonlyArray<GooglePlacedReview>,
    names: ReadonlyArray<string>,
    wish: GoogleReviewWish,
): GoogleReviewPage | GoogleReviewPageFault => {
    const orderBy = wish.orderBy ?? ""
    const order = ORDERS.get(orderBy)
    if (!order) return { fault: "Invalid orderBy: use rating, rating desc or updateTime desc." }
    const size = pageSizeOf(wish.pageSize, REVIEW_PAGE)
    if (size === null) return { fault: "Invalid page size." }
    const list = sha256Url([orderBy, ...names].join("\n"))
    const cursor = wish.pageToken ? cursorOf(wish.pageToken, list) : undefined
    if (cursor === null) return { fault: "Invalid page token." }
    const left = reviews
        .filter((entry) => cursor === undefined || order(placeOf(entry), cursor) > 0)
        .toSorted((one, two) => order(placeOf(one), placeOf(two)))
    const entries = left.slice(0, size)
    const last = entries.at(-1)
    if (!last || left.length === entries.length) return { entries }
    const next: GoogleReviewCursor = { list, ...placeOf(last) }
    return { entries, nextPageToken: Buffer.from(JSON.stringify(next)).toString("base64url") }
}
