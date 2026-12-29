import { createHash } from "node:crypto"
import type { SimulationContext, SimulationProfile } from "@modules/platform/simulation"
import type { TiktokAccount, TiktokState, TiktokVideo } from "./tiktok.contracts"

const ID_LENGTH = 32

/** The id of a profile at TikTok: the same profile always gets the same one. */
export const tiktokId = (kind: "open" | "union", profileId: string): string => {
    const seed = `${kind}:${profileId}`
    return `-${createHash("sha256").update(seed).digest("hex").slice(0, ID_LENGTH)}`
}

/** The account of a profile, made empty at its first sign-in. */
export const accountOf = (context: SimulationContext<TiktokState>, profile: SimulationProfile): TiktokAccount => {
    const found = context.state.accounts.find((account) => account.profileId === profile.id)
    if (found) return found
    const account: TiktokAccount = {
        profileId: profile.id,
        openId: tiktokId("open", profile.id),
        unionId: tiktokId("union", profile.id),
        username: `user.${profile.id.replaceAll(/[^a-z0-9]/gi, "").toLowerCase()}`,
        bio: "",
        followers: 0,
        following: 0,
    }
    context.state.accounts.push(account)
    return account
}

/** The videos of a profile that the display API shows: the public ones, the newest first. */
export const publicVideos = (state: TiktokState, profileId: string): ReadonlyArray<TiktokVideo> =>
    state.videos
        .filter((video) => video.profileId === profileId && video.privacy === "PUBLIC_TO_EVERYONE")
        .toSorted((one, two) => Date.parse(two.at) - Date.parse(one.at))

/** Every field of `user/info` for an account. */
export const userView = (
    context: SimulationContext<TiktokState>,
    account: TiktokAccount,
): Readonly<Record<string, unknown>> => {
    const videos = publicVideos(context.state, account.profileId)
    const avatar = `https://avatar.example.test/${account.openId}.png`
    return {
        open_id: account.openId,
        union_id: account.unionId,
        avatar_url: avatar,
        avatar_url_100: avatar,
        avatar_large_url: avatar,
        display_name: context.profiles.find((profile) => profile.id === account.profileId)?.name ?? account.username,
        bio_description: account.bio,
        profile_deep_link: `https://www.example.test/@${account.username}`,
        is_verified: false,
        username: account.username,
        follower_count: account.followers,
        following_count: account.following,
        likes_count: videos.reduce((sum, video) => sum + video.likes, 0),
        video_count: videos.length,
    }
}

/** Every field of a video. There is no real picture, so the addresses are made up or point at the simulator. */
export const videoView = (
    context: SimulationContext<TiktokState>,
    video: TiktokVideo,
): Readonly<Record<string, unknown>> => {
    const link = context.screenUrl(`/tiktok?video=${video.id}`)
    return {
        id: video.id,
        create_time: Math.floor(Date.parse(video.at) / 1000),
        cover_image_url: `https://cdn.example.test/tiktok/${video.id}.jpg`,
        share_url: link,
        video_description: video.title,
        duration: video.durationSeconds,
        height: 1920,
        width: 1080,
        title: video.title,
        embed_html: `<a href="${link}">TikTok</a>`,
        embed_link: link,
        like_count: video.likes,
        comment_count: video.comments,
        share_count: video.shares,
        view_count: video.views,
        is_aigc: false,
    }
}
