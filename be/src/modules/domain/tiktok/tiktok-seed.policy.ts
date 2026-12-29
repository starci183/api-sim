import { tiktokId } from "./tiktok-account.policy"
import type { TiktokState } from "./tiktok.contracts"
import { TIKTOK_SEED_ACCOUNTS, TIKTOK_SEED_VIDEOS } from "./tiktok.templates"

/** The sample data: two accounts and their videos; nobody has connected the app yet. */
export const tiktokSeed = (now: Date): TiktokState => ({
    accounts: TIKTOK_SEED_ACCOUNTS.map((account) => ({
        ...account,
        openId: tiktokId("open", account.profileId),
        unionId: tiktokId("union", account.profileId),
    })),
    videos: TIKTOK_SEED_VIDEOS.map(({ agoMs, views, ...video }) => ({
        ...video,
        views,
        likes: Math.floor(views / 12),
        comments: Math.floor(views / 90),
        shares: Math.floor(views / 200),
        durationSeconds: 24,
        at: new Date(now.getTime() - agoMs).toISOString(),
        madeByApp: false,
    })),
    publishes: [],
    signInRequests: [],
    codes: [],
    grants: [],
})
