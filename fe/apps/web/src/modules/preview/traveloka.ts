import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside TERA for Partners. */
export const readTravelokaPreview = async (): Promise<PreviewFilling> => {
    const quick = await getTranslations("workbench.quick.traveloka")
    const calls = await getTranslations("workbench.calls.traveloka")
    const ari = "/accom/v1/xml/opentravel/"
    return {
        vendor: "traveloka",
        screens: null,
        desk: { jobs: [], skin: "phone" },
        quick: [
            { id: "book", label: quick("book"), action: "book", body: {} },
            { id: "change", label: quick("change"), action: "change", body: {} },
            { id: "cancel", label: quick("cancel"), action: "cancel", body: {} },
            { id: "look", label: quick("look"), action: "check-availability", body: {} },
        ],
        calls: [
            { method: "POST", path: ari, holds: "ari/:ping", label: calls("ping") },
            { method: "POST", path: ari, holds: "accom-rooms", label: calls("mapping") },
            { method: "POST", path: ari, holds: "availability-restrictions", label: calls("push") },
        ],
    }
}
