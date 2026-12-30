import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside Agoda's hotel app. */
export const readAgodaPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.agoda")
    const quick = await getTranslations("workbench.quick.agoda")
    return {
        vendor: "agoda",
        screens: null,
        // the hotel's app has no button for what a guest does: a new booking stands with the played person
        desk: { jobs: [], skin: "phone", usesPlayed: true },
        quick: [{ id: "book", label: quick("book"), action: "book", body: {} }],
        calls: [
            { method: "POST", path: "/token-based-authentication/", label: calls("token") },
            { method: "GET", path: "/api/v1/messaging/", label: calls("read") },
            { method: "POST", path: "/api/v1/messaging/", label: calls("send") },
            { method: "PUT", path: "/api/v1/messaging/", label: calls("markRead") },
            { method: "POST", path: "/api", label: calls("bookings") },
        ],
    }
}
