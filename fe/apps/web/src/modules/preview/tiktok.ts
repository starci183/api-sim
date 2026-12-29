import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside the shop's page. A stranger sends the app nothing from it, so there is no quick phrase. */
export const readTiktokPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.tiktok")
    return {
        vendor: "tiktok",
        screens: null,
        quick: [],
        calls: [
            { method: "POST", path: "/v2/post/publish/", label: calls("publish") },
            { method: "POST", path: "/v2/video/", label: calls("videos") },
            { method: "GET", path: "/v2/user/info", label: calls("user") },
            { method: "POST", path: "/v2/oauth/", label: calls("token") },
            { method: "GET", path: "/", label: calls("read") },
        ],
    }
}
