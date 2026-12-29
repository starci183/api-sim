import "server-only"
import { getTranslations } from "next-intl/server"
import type { NamedCall, PreviewFilling } from "@/modules/types"

/** The methods of the bot that have a name of their own: how the address goes on after the token, and the word in the catalog. */
const METHODS = [
    { holds: "/sendMessage", id: "message" },
    { holds: "/sendPhoto", id: "photo" },
    { holds: "/sendDocument", id: "document" },
    { holds: "/sendChatAction", id: "action" },
    { holds: "/answerCallbackQuery", id: "answer" },
    { holds: "/editMessage", id: "edit" },
    { holds: "/deleteMessage", id: "delete" },
    { holds: "/getUpdates", id: "updates" },
    { holds: "/setWebhook", id: "webhook" },
    { holds: "/deleteWebhook", id: "unhook" },
    { holds: "/getFile", id: "file" },
] as const

/** What stands beside the chat with a bot. */
export const readTelegramPreview = async (): Promise<PreviewFilling> => {
    const quick = await getTranslations("workbench.quick.telegram")
    const calls = await getTranslations("workbench.calls.telegram")
    // an app may call every method by GET or by POST
    const named = ["POST", "GET"].flatMap((method): ReadonlyArray<NamedCall> => [
        ...METHODS.map(({ holds, id }) => ({ method, path: "/bot", holds, label: calls(id) })),
        { method, path: "/file/", label: calls("download") },
        // the pictures of the chat, which this screen reads and no bot does
        { method, path: "/files/", label: calls("view") },
        { method, path: "/", label: calls("other") },
    ])
    return {
        vendor: "telegram",
        screens: null,
        quick: [
            { id: "start", label: quick("start"), action: "start", body: {} },
            { id: "size", label: quick("size"), action: "messages", body: { text: quick("size") } },
            { id: "picture", label: quick("picture"), action: "messages", body: { text: "", image: true } },
        ],
        calls: named,
    }
}
