import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside the sales desk of Dynamics 365. */
export const readDynamicsPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.dynamics365")
    const api = "/api/data/v9"
    return {
        vendor: "dynamics365",
        screens: null,
        desk: { jobs: ["web-lead", "contact", "account"], skin: "window" },
        quick: [],
        calls: [
            { method: "POST", path: "/", holds: "oauth2", label: calls("token") },
            { method: "GET", path: api, holds: "$deltatoken", label: calls("changes") },
            { method: "GET", path: api, label: calls("read") },
            { method: "POST", path: api, label: calls("create") },
            { method: "PATCH", path: api, label: calls("update") },
            { method: "DELETE", path: api, label: calls("delete") },
        ],
    }
}
