import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside the shop's place. A review names its location, which only the vendor's data holds, so none is sent with one press. */
export const readGooglePreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.google")
    return {
        vendor: "google",
        screens: null,
        quick: [],
        calls: [
            { method: "PUT", path: "/v4/accounts/", label: calls("reply") },
            { method: "DELETE", path: "/v4/accounts/", label: calls("unreply") },
            { method: "GET", path: "/v4/accounts/", label: calls("reviews") },
            { method: "GET", path: "/", label: calls("read") },
        ],
    }
}
