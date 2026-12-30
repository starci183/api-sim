import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { tiktokDress, tiktokId } from "./tiktok-account.policy"
import type { TiktokState } from "./tiktok.contracts"
import { TIKTOK_SEED_ACCOUNTS, TIKTOK_SEED_VIDEOS } from "./tiktok.templates"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const sampleAccounts = (shopId: string): TiktokState["accounts"] =>
    TIKTOK_SEED_ACCOUNTS.map((account) => ({
        ...account,
        name: null,
        avatar: null,
        verified: false,
        openId: tiktokId("open", account.profileId, shopId),
        unionId: tiktokId("union", account.profileId, shopId),
    }))

const sampleVideos = (now: Date): TiktokState["videos"] =>
    TIKTOK_SEED_VIDEOS.map(({ agoMs, views, ...video }) => ({
        ...video,
        views,
        likes: Math.floor(views / 12),
        comments: Math.floor(views / 90),
        shares: Math.floor(views / 200),
        durationSeconds: 24,
        at: new Date(now.getTime() - agoMs).toISOString(),
        madeByApp: false,
    }))

/** The account of the shop, and in the sample a second person and the videos of both; nobody has connected the app yet. */
export const tiktokSeed = (now: Date, { shop, place, content }: Opening): TiktokState => {
    const state: TiktokState = {
        shopProfileId: "",
        accounts: content === "sample" ? sampleAccounts(shop.id) : [],
        videos: content === "sample" ? sampleVideos(now) : [],
        publishes: [],
        signInRequests: [],
        codes: [],
        grants: [],
    }
    tiktokDress(state, shop, place)
    return state
}
