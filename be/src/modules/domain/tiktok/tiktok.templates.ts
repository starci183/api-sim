import { TIKTOK_MESSAGES } from "./messages/tiktok.messages"
import type { TiktokAccount, TiktokPrivacy } from "./tiktok.contracts"

const seedText = (key: string): string => TIKTOK_MESSAGES.vi[key] ?? ""

/** The scopes the simulated app may ask for. */
export const TIKTOK_SCOPES: ReadonlyArray<string> = [
    "user.info.basic",
    "user.info.profile",
    "user.info.stats",
    "video.list",
    "video.publish",
    "video.upload",
]

/** Which scope each field of `user/info` needs. */
export const TIKTOK_USER_FIELDS: Readonly<Record<string, string>> = {
    open_id: "user.info.basic",
    union_id: "user.info.basic",
    avatar_url: "user.info.basic",
    avatar_url_100: "user.info.basic",
    avatar_large_url: "user.info.basic",
    display_name: "user.info.basic",
    bio_description: "user.info.profile",
    profile_deep_link: "user.info.profile",
    is_verified: "user.info.profile",
    username: "user.info.profile",
    follower_count: "user.info.stats",
    following_count: "user.info.stats",
    likes_count: "user.info.stats",
    video_count: "user.info.stats",
}

/** The fields a video may be asked for. */
export const TIKTOK_VIDEO_FIELDS: ReadonlyArray<string> = [
    "id",
    "create_time",
    "cover_image_url",
    "share_url",
    "video_description",
    "duration",
    "height",
    "width",
    "title",
    "embed_html",
    "embed_link",
    "like_count",
    "comment_count",
    "share_count",
    "view_count",
    "is_aigc",
]

/** The privacy levels a public sample account may post with. */
export const TIKTOK_PRIVACY_OPTIONS: ReadonlyArray<TiktokPrivacy> = [
    "PUBLIC_TO_EVERYONE",
    "MUTUAL_FOLLOW_FRIENDS",
    "SELF_ONLY",
]

/** The reasons a publish can fail with, in the vendor's words. */
export const TIKTOK_FAIL_REASONS: ReadonlyArray<string> = [
    "file_format_check_failed",
    "duration_check_failed",
    "frame_rate_check_failed",
    "picture_size_check_failed",
    "internal",
    "video_pull_failed",
    "photo_pull_failed",
    "publish_cancelled",
    "auth_removed",
    "spam_risk",
    "spam_risk_text",
    "spam_risk_too_many_posts",
    "spam_risk_user_banned_from_posting",
]

/** The sample accounts; their profile ids are the first people of every fresh simulator. */
export const TIKTOK_SEED_ACCOUNTS: ReadonlyArray<
    Omit<TiktokAccount, "openId" | "unionId" | "name" | "avatar" | "verified">
> = [
    { profileId: "p-an", username: "tiemmau", bio: seedText("seed.bio"), followers: 1280, following: 36 },
    { profileId: "p-binh", username: "binh.example", bio: "", followers: 42, following: 120 },
]

/** One video a sample account already had. */
export interface TiktokSeedVideo {
    /** The vendor's id of the video. */
    readonly id: string
    /** Whose video it is. */
    readonly profileId: string
    /** The caption. */
    readonly title: string
    /** Who may see it. */
    readonly privacy: TiktokPrivacy
    /** The colour of the plain cover. */
    readonly coverColor: string
    /** How long before the start it was posted. */
    readonly agoMs: number
    /** How often it was watched; likes, comments and shares are fractions of it. */
    readonly views: number
}

/** The sample videos, the newest first. */
export const TIKTOK_SEED_VIDEOS: ReadonlyArray<TiktokSeedVideo> = [
    {
        id: "7000000000000004",
        profileId: "p-an",
        title: seedText("seed.videoDraft"),
        privacy: "SELF_ONLY",
        coverColor: "violet",
        agoMs: 3_600_000,
        views: 0,
    },
    {
        id: "7000000000000003",
        profileId: "p-an",
        title: seedText("seed.videoPacking"),
        privacy: "PUBLIC_TO_EVERYONE",
        coverColor: "teal",
        agoMs: 86_400_000,
        views: 5400,
    },
    {
        id: "7000000000000002",
        profileId: "p-binh",
        title: seedText("seed.videoCamera"),
        privacy: "PUBLIC_TO_EVERYONE",
        coverColor: "blue",
        agoMs: 172_800_000,
        views: 310,
    },
    {
        id: "7000000000000001",
        profileId: "p-an",
        title: seedText("seed.videoNew"),
        privacy: "PUBLIC_TO_EVERYONE",
        coverColor: "orange",
        agoMs: 259_200_000,
        views: 2100,
    },
]
