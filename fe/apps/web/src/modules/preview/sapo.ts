import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside Sapo's app. */
export const readSapoPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.sapo")
    const orders = "/admin/orders.json"
    const hooks = "/admin/webhooks.json"
    return {
        vendor: "sapo",
        screens: null,
        desk: { jobs: ["web-order", "pos-sale", "customer"], asideJobs: ["web-order"], skin: "phone" },
        quick: [],
        calls: [
            { method: "GET", path: orders, label: calls("orders") },
            { method: "POST", path: hooks, label: calls("subscribe") },
        ],
    }
}
