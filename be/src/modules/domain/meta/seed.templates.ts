import { META_SEED_COPY } from "./messages/meta.messages"
import type { MetaPlatform } from "./meta.contracts"

/** The invented Page. */
export interface SeedPage {
    /** Numeric Page id of the sample shop. */
    readonly id: string
    /** Page name in the sample copy. */
    readonly name: string
    /** Business category in the sample copy. */
    readonly category: string
    /** Id of the linked Instagram account. */
    readonly instagramId: string
    /** Handle of the linked account, without `@`. */
    readonly instagramUsername: string
    /** Follower count the sample starts with. */
    readonly followers: number
}

/** One line of a sample chat. */
export interface SeedLine {
    /** Who says the line. */
    readonly from: "customer" | "page"
    /** Words of the line, from the sample copy. */
    readonly text: string
}

/** One sample conversation. */
export interface SeedChat {
    /** Simulator profile that plays the customer. */
    readonly profileId: string
    /** Chat product the sample thread lives in. */
    readonly platform: MetaPlatform
    /** Messages of the thread, oldest first. */
    readonly lines: ReadonlyArray<SeedLine>
}

/** One sample comment. */
export interface SeedComment {
    /** Simulator profile that wrote the comment. */
    readonly profileId: string
    /** Comment text from the sample copy. */
    readonly message: string
}

/** One sample post. */
export interface SeedPost {
    /** Page post or Instagram media. */
    readonly platform: MetaPlatform
    /** Post text from the sample copy. */
    readonly message: string
    /** True attaches a sample picture. */
    readonly picture: boolean
    /** Like count the sample starts with. */
    readonly likes: number
    /** Comments the post starts with. */
    readonly comments: ReadonlyArray<SeedComment>
}

/** A sample lead form. */
export interface SeedForm {
    /** Fixed form id, so an app can ask for it after a reset. */
    readonly id: string
    /** Form title in the sample copy. */
    readonly name: string
}

/** The invented shop of the sample data. */
export const SEED_PAGE: SeedPage = {
    id: "100900000000001",
    name: META_SEED_COPY.pageName,
    category: META_SEED_COPY.pageCategory,
    instagramId: "17840000000000001",
    instagramUsername: "tiem.mau",
    followers: 128,
}

/** The conversations of the sample data: a profile of the engine, a platform and the lines of the chat. */
export const SEED_CHATS: ReadonlyArray<SeedChat> = [
    {
        profileId: "p-an",
        platform: "messenger",
        lines: [
            { from: "customer", text: META_SEED_COPY.askSize },
            { from: "page", text: META_SEED_COPY.answerSize },
        ],
    },
    { profileId: "p-binh", platform: "messenger", lines: [{ from: "customer", text: META_SEED_COPY.askShipping }] },
    { profileId: "p-chi", platform: "instagram", lines: [{ from: "customer", text: META_SEED_COPY.askColor }] },
]

/** The posts of the sample data, newest first, with their comments. */
export const SEED_POSTS: ReadonlyArray<SeedPost> = [
    {
        platform: "messenger",
        message: META_SEED_COPY.newStock,
        picture: true,
        likes: 12,
        comments: [
            { profileId: "p-binh", message: META_SEED_COPY.askPrice },
            { profileId: "p-dung", message: META_SEED_COPY.praise },
        ],
    },
    {
        platform: "messenger",
        message: META_SEED_COPY.hours,
        picture: false,
        likes: 3,
        comments: [],
    },
    {
        platform: "instagram",
        message: META_SEED_COPY.corner,
        picture: true,
        likes: 27,
        comments: [{ profileId: "p-em", message: META_SEED_COPY.cute }],
    },
]

/** The lead form of the sample data. */
export const SEED_FORM: SeedForm = { id: "200900000000001", name: META_SEED_COPY.leadForm }
