import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { ZaloMessage } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"

type Vendor = Required<SimulationVendor<ZaloStore>>

const FILES = "/files/"

/**
 * Whose call it is: the app id opens the permission page and buys the tokens, the living access token carries every other
 * call, and a file belongs to the shop it was uploaded at.
 */
export const zaloOwns: Vendor["owns"] = ({ path, query, headers, rawBody }, { state, settings }) => {
    const isOwnApp = (appId: string | null): boolean => matchesSecret(appId ?? "", settings.values.appId ?? "")
    if (path === "/v4/oa/permission") return isOwnApp(query.get("app_id"))
    if (path === "/v4/oa/access_token") return isOwnApp(new URLSearchParams(rawBody.toString("utf8")).get("app_id"))
    if (path.startsWith(FILES)) return state.uploads.some(({ id }) => id === path.slice(FILES.length))
    return matchesSecret(headers.access_token ?? "", state.tokens?.accessToken ?? "")
}

/** The connected app keeps its tokens. */
export const zaloKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
}

/** The picture of a message as a file can hold it: an upload by its bytes, one out of a file by its address. */
const pictureOf = (state: ZaloStore, { kind, url }: ZaloMessage): string | null => {
    if (kind !== "image" || url === null) return null
    const upload = state.uploads.find(({ id }) => url.endsWith(`${FILES}${id}`))
    return upload ? `data:${upload.type};base64,${upload.content}` : url
}

/** The conversations, for a download. What a file has no form for (a place on the map, a sticker, a button) is left out. */
export const zaloTell: Vendor["tell"] = (state) => ({
    conversations: state.conversations.map((chat) => ({
        on: "zalo",
        personId: chat.profileId,
        messages: chat.messages
            .filter((message) => message.hidden !== true)
            .map((message) => ({
                from: message.from === "customer" ? "customer" : "shop",
                text: message.text ?? message.fileName ?? "",
                picture: pictureOf(state, message),
                at: message.at,
            })),
    })),
})
