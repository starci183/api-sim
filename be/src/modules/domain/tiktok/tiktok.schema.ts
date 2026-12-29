import { z } from "zod"
import { TIKTOK_FAIL_REASONS } from "./tiktok.templates"

const TITLE_MAX = 2200
const TEXT_MAX = 2000
const ID_MAX = 100
const PAGE_MAX = 20

const privacy = z.enum(["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"])

const bytes = z.number().int().positive()

/** A file the app uploads itself. */
export interface TiktokFileSource {
    /** The kind of source. */
    readonly source: "FILE_UPLOAD"
    /** The whole size in bytes. */
    readonly video_size: number
    /** The size of each chunk but the last. */
    readonly chunk_size: number
    /** How many chunks. */
    readonly total_chunk_count: number
}

/** A video TikTok would fetch; the simulator never does. */
export interface TiktokPullSource {
    /** The kind of source. */
    readonly source: "PULL_FROM_URL"
    /** Where the video would be fetched from. */
    readonly video_url: string
}

/** Where the video of a new publish comes from. */
export type TiktokSourceInfo = TiktokFileSource | TiktokPullSource

/** A schema that reads a `T`. */
export type TiktokReader<T> = z.ZodType<T>

const source: TiktokReader<TiktokSourceInfo> = z.discriminatedUnion("source", [
    z.object({
        source: z.literal("FILE_UPLOAD"),
        video_size: bytes,
        chunk_size: bytes,
        total_chunk_count: bytes,
    }),
    z.object({ source: z.literal("PULL_FROM_URL"), video_url: z.url({ protocol: /^https?$/ }).max(TEXT_MAX) }),
])

/** How a direct post looks and who sees it. */
export interface TiktokPostInfo {
    /** Who may see the video. */
    readonly privacy_level: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "FOLLOWER_OF_CREATOR" | "SELF_ONLY"
    /** The caption. */
    readonly title?: string | undefined
}

/** The body of a direct post. */
export interface TiktokDirectBody {
    /** How the post looks and who sees it. */
    readonly post_info: TiktokPostInfo
    /** Where the video comes from. */
    readonly source_info: TiktokSourceInfo
}

/** The body of `video/init`; unknown flags are dropped. */
export const tiktokDirectSchema: z.ZodType<TiktokDirectBody> = z.object({
    post_info: z.object({
        privacy_level: privacy,
        title: z.string().max(TITLE_MAX).optional(),
        brand_content_toggle: z.boolean(),
        brand_organic_toggle: z.boolean(),
    }),
    source_info: source,
})

/** The body of an upload to the inbox. */
export interface TiktokInboxBody {
    /** Where the video comes from. */
    readonly source_info: TiktokSourceInfo
}

/** The body of `inbox/video/init`. */
export const tiktokInboxSchema: z.ZodType<TiktokInboxBody> = z.object({ source_info: source })

/** The body of `video/list`. */
export interface TiktokListBody {
    /** Only videos posted before this time, in ms. */
    readonly cursor?: number | undefined
    /** How many a page. */
    readonly max_count?: number | undefined
}

/** The body of `video/list`; both fields are optional. */
export const tiktokListSchema: z.ZodType<TiktokListBody> = z.object({
    cursor: z.number().int().nonnegative().optional(),
    max_count: z.number().int().positive().max(PAGE_MAX).optional(),
})

/** The videos a query asks for. */
export interface TiktokVideoFilter {
    /** The ids, at most twenty. */
    readonly video_ids: ReadonlyArray<string>
}

/** The body of `video/query`. */
export interface TiktokQueryBody {
    /** Which videos. */
    readonly filters: TiktokVideoFilter
}

/** The body of `video/query`, at most twenty ids. */
export const tiktokQuerySchema: z.ZodType<TiktokQueryBody> = z.object({
    filters: z.object({ video_ids: z.array(z.string().max(ID_MAX)).min(1).max(PAGE_MAX) }),
})

/** The body of `status/fetch`. */
export interface TiktokStatusBody {
    /** The publish asked about. */
    readonly publish_id: string
}

/** The body of `status/fetch`. */
export const tiktokStatusSchema: z.ZodType<TiktokStatusBody> = z.object({ publish_id: z.string().max(ID_MAX) })

/** The read body of `POST /_sim/tiktok/sign-in`. */
export interface TiktokSignInBody {
    /** Which sign-in page is answered. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
    /** Who signs in; needed to allow. */
    readonly profileId?: string | undefined
    /** The scopes allowed; all asked for when absent. */
    readonly scopes?: ReadonlyArray<string> | undefined
}

/** The body of `sign-in`. */
export const tiktokSignInSchema: z.ZodType<TiktokSignInBody> = z.strictObject({
    requestId: z.string().max(ID_MAX).meta({
        description: "The sign-in page the app opened.",
        "x-sim-source": "signInRequests",
    }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
    profileId: z.string().max(ID_MAX).optional().meta({
        description: "Who signs in; needed to allow.",
        "x-sim-source": "profiles",
    }),
    scopes: z
        .array(
            z.string().max(ID_MAX).meta({
                "x-sim-source": "signInRequests.scopes",
            }),
        )
        .max(PAGE_MAX)
        .optional()
        .meta({ description: "The permissions allowed; all the app asked for when absent." }),
})

/** The read body of `POST /_sim/tiktok/publish-finish`. */
export interface TiktokFinishBody {
    /** The publish to finish. */
    readonly publishId: string
    /** Why it fails; absent completes it. */
    readonly failReason?: string | undefined
}

/** The body of `publish-finish`. */
export const tiktokFinishSchema: z.ZodType<TiktokFinishBody> = z.strictObject({
    publishId: z.string().max(ID_MAX).meta({
        description: "A publish the app started and that is still waiting.",
        "x-sim-source": "publishes",
    }),
    failReason: z
        .string()
        .max(ID_MAX)
        .optional()
        .meta({ description: "Why the publish fails; absent completes it.", enum: [...TIKTOK_FAIL_REASONS] }),
})

/** The read body of `POST /_sim/tiktok/revoke`. */
export interface TiktokRevokeBody {
    /** Who removes the app. */
    readonly profileId: string
}

/** The body of `revoke`. */
export const tiktokRevokeSchema: z.ZodType<TiktokRevokeBody> = z.strictObject({
    profileId: z.string().max(ID_MAX).meta({
        description: "A person who connected the app and now removes it.",
        "x-sim-source": "grants.profileId",
    }),
})

/** The read body of `sample-publish`. */
export interface TiktokSampleBody {
    /** Whose account it goes to. */
    readonly profileId: string
    /** The caption. */
    readonly title: string
}

/** The body of `sample-publish`. */
export const tiktokSampleSchema: z.ZodType<TiktokSampleBody> = z.strictObject({
    profileId: z.string().max(ID_MAX).meta({
        description: "The person whose account the video goes to.",
        "x-sim-source": "profiles",
    }),
    title: z.string().max(ID_MAX).meta({ description: "The caption of the sample." }),
})
