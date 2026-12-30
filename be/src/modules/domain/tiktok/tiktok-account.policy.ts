import { createHash } from "node:crypto"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { TiktokAccount, TiktokState, TiktokVideo } from "./tiktok.contracts"

type Shop = SimulationContext<TiktokState>["shop"]

const ID_LENGTH = 32

/** The shop whose ids are the fixed ones of the sample; the account of its owner is the shop's. */
const SAMPLE_SHOP = { id: "tiem-mau", profileId: "p-an" }

/** The id of a profile at TikTok: the same profile always gets the same one from the same shop's app, and another elsewhere. */
export const tiktokId = (kind: "open" | "union", profileId: string, shopId: string): string => {
    const seed = shopId === SAMPLE_SHOP.id ? `${kind}:${profileId}` : `${kind}:${shopId}:${profileId}`
    return `-${createHash("sha256").update(seed).digest("hex").slice(0, ID_LENGTH)}`
}

/** An account nobody has filled in. */
const emptyAccount = (profileId: string, shopId: string): TiktokAccount => ({
    profileId,
    name: null,
    avatar: null,
    verified: false,
    openId: tiktokId("open", profileId, shopId),
    unionId: tiktokId("union", profileId, shopId),
    username: `user.${profileId.replaceAll(/[^a-z0-9]/gi, "").toLowerCase()}`,
    bio: "",
    followers: 0,
    following: 0,
})

/** Makes an empty account for a person who signs in for the first time. */
export const openAccountOf = (context: SimulationContext<TiktokState>, profileId: string): void => {
    if (context.state.accounts.some((account) => account.profileId === profileId)) return
    context.state.accounts.push(emptyAccount(profileId, context.shop.id))
}

/** Shows the shop as it is now on its own account; the accounts of people stay. */
export const tiktokDress = (state: TiktokState, shop: Shop, place: SimulationContext<TiktokState>["place"]): void => {
    const profileId = shop.id === SAMPLE_SHOP.id ? SAMPLE_SHOP.profileId : `shop:${shop.id}`
    const { name = shop.name, logo = null, verified = false, description = "", followers = 0 } = place ?? {}
    const handle = place?.fields.handle ?? ""
    const old = state.accounts.find((account) => account.profileId === profileId)
    const account: TiktokAccount = {
        ...(old ?? emptyAccount(profileId, shop.id)),
        name,
        avatar: logo,
        verified,
        username: handle,
        bio: description,
        followers,
    }
    state.shopProfileId = profileId
    // the accounts a release before the shops saved have no name, picture or mark of their own
    const plain = { name: null, avatar: null, verified: false }
    const others = state.accounts.map((candidate) => (candidate === old ? account : { ...plain, ...candidate }))
    state.accounts = old ? others : [account, ...others]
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
    const avatar =
        account.avatar === null
            ? `https://avatar.example.test/${account.openId}.png`
            : context.pictureUrl(account.avatar)
    return {
        open_id: account.openId,
        union_id: account.unionId,
        avatar_url: avatar,
        avatar_url_100: avatar,
        avatar_large_url: avatar,
        display_name:
            account.name ??
            context.profiles.find((profile) => profile.id === account.profileId)?.name ??
            account.username,
        bio_description: account.bio,
        profile_deep_link: `https://www.example.test/@${account.username}`,
        is_verified: account.verified,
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
