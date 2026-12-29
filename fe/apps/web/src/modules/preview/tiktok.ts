import "server-only"
import type { PreviewFilling } from "@/modules/types"
import { readSilentPreview } from "./silent"

/** What stands beside the shop's page. A stranger sends the app nothing from it, so there is no quick phrase. */
export const readTiktokPreview = (): Promise<PreviewFilling> =>
    readSilentPreview("tiktok", [
        ["POST", "/v2/post/publish/", "publish"],
        ["POST", "/v2/video/", "videos"],
        ["GET", "/v2/user/info", "user"],
        ["POST", "/v2/oauth/", "token"],
        ["GET", "/", "read"],
    ])
