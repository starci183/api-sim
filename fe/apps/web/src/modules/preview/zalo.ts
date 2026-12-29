import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside the chat with an Official Account. */
export const readZaloPreview = async (): Promise<PreviewFilling> => {
    const quick = await getTranslations("workbench.quick.zalo")
    const calls = await getTranslations("workbench.calls.zalo")
    return {
        vendor: "zalo",
        screens: null,
        quick: [
            { id: "size", label: quick("size"), action: "messages", body: { text: quick("size") } },
            { id: "hours", label: quick("hours"), action: "messages", body: { text: quick("hours") } },
            { id: "picture", label: quick("picture"), action: "messages", body: { kind: "image" } },
        ],
        calls: [
            { method: "POST", path: "/v3.0/oa/message/", label: calls("message") },
            { method: "POST", path: "/v2.0/oa/upload/", label: calls("upload") },
            { method: "POST", path: "/message/template", label: calls("template") },
            { method: "POST", path: "/v4/oa/access_token", label: calls("token") },
            { method: "GET", path: "/v4/oa/permission", label: calls("permission") },
            { method: "GET", path: "/v3.0/oa/user/", label: calls("user") },
            { method: "GET", path: "/", label: calls("read") },
        ],
    }
}
