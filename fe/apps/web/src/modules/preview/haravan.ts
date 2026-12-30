import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside Haravan's app. */
export const readHaravanPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.haravan")
    const orders = "/com/orders.json"
    const hooks = "/api/subscribe"
    return {
        vendor: "haravan",
        screens: null,
        desk: { jobs: ["web-order", "pos-sale", "customer"], asideJobs: ["web-order"], skin: "window" },
        quick: [],
        calls: [
            { method: "GET", path: orders, label: calls("orders") },
            { method: "POST", path: hooks, label: calls("subscribe") },
        ],
    }
}
