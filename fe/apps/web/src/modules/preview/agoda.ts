import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"
import { phoneDeskPreview } from "./phone-desk"

/** What stands beside Agoda's hotel app. */
export const readAgodaPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.agoda")
    const quick = await getTranslations("workbench.quick.agoda")
    return phoneDeskPreview("agoda", quick("book"), [
        { method: "POST", path: "/token-based-authentication/", label: calls("token") },
        { method: "GET", path: "/api/v1/messaging/", label: calls("read") },
        { method: "POST", path: "/api/v1/messaging/", label: calls("send") },
        { method: "PUT", path: "/api/v1/messaging/", label: calls("markRead") },
        { method: "POST", path: "/api", label: calls("bookings") },
    ])
}
