import type { ShopComment, ShopContent } from "@modules/platform/simulation-vendor"
import { screenPicture } from "./shop-picture.policy"

const AGO = /^-(?=\d)(?:(\d{1,4})d)?(?:(\d{1,2})h)?(?:(\d{1,2})m)?$/
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/
const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/** Unix milliseconds, or null when the text is no time. */
export type WorldTime = number | null

/** The instant of an `at` of a world file: a moment with its zone, or a time before `now` such as `-2d3h`. */
export const worldTime = (at: string, now: Date): WorldTime => {
    const ago = AGO.exec(at)
    if (ago) {
        const [, days = "0", hours = "0", minutes = "0"] = ago
        return now.getTime() - Number(days) * DAY_MS - Number(hours) * HOUR_MS - Number(minutes) * MINUTE_MS
    }
    const moment = MOMENT.test(at) ? Date.parse(at) : Number.NaN
    return Number.isNaN(moment) ? null : moment
}

/** Something that happened at a time. */
interface Dated {
    readonly at: string
}

/** The list with every time as an ISO instant, the oldest first; things of one instant keep their order. */
const dated = <Item extends Dated>(items: ReadonlyArray<Item>, now: Date): Array<Item> =>
    items
        .map((item) => ({ item, time: worldTime(item.at, now) ?? now.getTime() }))
        .toSorted((one, two) => one.time - two.time)
        .map(({ item, time }) => ({ ...item, at: new Date(time).toISOString() }))

/**
 * What a shop's file tells, at the time it is opened: only of people who exist, every list oldest first, and every picture
 * as an address a screen can show.
 */
export const contentAt = (content: ShopContent, now: Date, people: ReadonlySet<string>): ShopContent => {
    const isKnown = (personId: string | null): boolean => personId === null || people.has(personId)
    const comments = (list: ReadonlyArray<ShopComment>): Array<ShopComment> =>
        dated(
            list.filter((comment) => isKnown(comment.personId)),
            now,
        ).map((comment) => ({ ...comment, replies: comments(comment.replies) }))
    return {
        posts: dated(content.posts, now).map((post) => ({
            ...post,
            picture: screenPicture(post.picture),
            comments: comments(post.comments),
        })),
        conversations: content.conversations
            .filter((conversation) => isKnown(conversation.personId))
            .map((conversation) => ({
                ...conversation,
                messages: dated(conversation.messages, now).map((message) => ({
                    ...message,
                    picture: screenPicture(message.picture),
                })),
            })),
        transactions: dated(content.transactions, now),
        reviews: dated(
            (content.reviews ?? []).filter((review) => isKnown(review.personId)),
            now,
        ).map((review) => ({ ...review, reply: dated(review.reply === null ? [] : [review.reply], now)[0] ?? null })),
    }
}

/** A shop nothing has happened at yet. */
export const NO_CONTENT: ShopContent = { posts: [], conversations: [], transactions: [] }
