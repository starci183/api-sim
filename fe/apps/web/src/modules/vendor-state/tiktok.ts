import { z } from "zod"

/** An account, as TikTok's data holds it. */
export interface TiktokStateAccount {
    readonly profileId: string
    readonly username: string
    readonly bio: string
    readonly followers: number
    readonly following: number
}

/** A posted video, as TikTok's data holds it. */
export interface TiktokStateVideo {
    readonly id: string
    readonly profileId: string
    readonly title: string
    readonly privacy: string
    readonly coverColor: string
    readonly at: string
    readonly views: number
    readonly likes: number
    readonly comments: number
    readonly shares: number
}

/** The shop's account and what a stranger can watch on it, the newest first. */
interface TiktokStateShop {
    readonly account: TiktokStateAccount
    readonly videos: ReadonlyArray<TiktokStateVideo>
}

const STATE = z.object({
    accounts: z.array(
        z.object({
            profileId: z.string(),
            username: z.string(),
            bio: z.string(),
            followers: z.number(),
            following: z.number(),
        }),
    ),
    videos: z.array(
        z.object({
            id: z.string(),
            profileId: z.string(),
            title: z.string(),
            privacy: z.string(),
            coverColor: z.string(),
            at: z.string(),
            views: z.number(),
            likes: z.number(),
            comments: z.number(),
            shares: z.number(),
        }),
    ),
})

/** The shop's account in TikTok's data: the first one, with its public videos. Nothing until it is read. */
export const tiktokShopOf = (data: unknown): TiktokStateShop | undefined => {
    const state = STATE.safeParse(data).data
    const account = state?.accounts[0]
    if (state === undefined || account === undefined) return undefined
    const videos = state.videos
        .filter((each) => each.profileId === account.profileId && each.privacy === "PUBLIC_TO_EVERYONE")
        .toSorted((a, b) => b.at.localeCompare(a.at))
    return { account, videos }
}
