import "server-only"
import { getTranslations } from "next-intl/server"
import type { NamedCall } from "@/modules/types"

/** What the desk of Agoda calls the calls of the app; of several paths that fit, the longest names the call. */
export const readAgodaCalls = async (): Promise<ReadonlyArray<NamedCall>> => {
    const t = await getTranslations("workbench.calls.agoda")
    return [
        { method: "POST", path: "/token-based-authentication/", label: t("token") },
        { method: "GET", path: "/api/v1/messaging/", label: t("read") },
        { method: "POST", path: "/api/v1/messaging/", label: t("send") },
        { method: "PUT", path: "/api/v1/messaging/", label: t("markRead") },
        { method: "POST", path: "/api", label: t("bookings") },
    ]
}
