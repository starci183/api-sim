import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** The calls of the app at each vendor whose screen is only looked at, and what each is named. */
const CALLS = {
    google: [
        ["PUT", "/v4/accounts/", "google.reply"],
        ["DELETE", "/v4/accounts/", "google.unreply"],
        ["GET", "/v4/accounts/", "google.reviews"],
        ["GET", "/o/oauth2/", "google.consent"],
        ["POST", "/token", "google.token"],
        ["POST", "/revoke", "google.revoke"],
        ["GET", "/", "google.read"],
    ],
    tiktok: [
        ["POST", "/v2/post/publish/", "tiktok.publish"],
        ["POST", "/v2/video/", "tiktok.videos"],
        ["GET", "/v2/user/info", "tiktok.user"],
        ["POST", "/v2/oauth/", "tiktok.token"],
        ["GET", "/", "tiktok.read"],
    ],
} as const

/**
 * What stands beside a screen that has no quick phrase: a stranger sends the app nothing from a TikTok page, and a review
 * names its location, which only Google's data holds.
 */
export const readWatchedPreview = async (vendor: keyof typeof CALLS): Promise<PreviewFilling> => {
    const t = await getTranslations("workbench.calls")
    return {
        vendor,
        screens: null,
        quick: [],
        calls: CALLS[vendor].map(([method, path, name]) => ({ method, path, label: t(name) })),
    }
}
