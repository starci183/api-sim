import "server-only"
import type { PreviewFilling } from "@/modules/types"
import { readSilentPreview } from "./silent"

/** What stands beside the shop's place. A review names its location, which only the vendor's data holds, so none is sent with one press. */
export const readGooglePreview = (): Promise<PreviewFilling> =>
    readSilentPreview("google", [
        ["PUT", "/v4/accounts/", "reply"],
        ["DELETE", "/v4/accounts/", "unreply"],
        ["GET", "/v4/accounts/", "reviews"],
        ["GET", "/o/oauth2/", "consent"],
        ["POST", "/token", "token"],
        ["POST", "/revoke", "revoke"],
        ["GET", "/", "read"],
    ])
