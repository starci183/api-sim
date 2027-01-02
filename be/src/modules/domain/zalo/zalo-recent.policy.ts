import type { SimulationContext, SimulationRequest, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { ZaloConversation, ZaloMessage } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { parsedText } from "./zalo-body.policy"
import { type ZaloWork, zaloRoute } from "./zalo-route.policy"
import { zaloListedId } from "./zalo-secret.policy"
import { zaloMessageListQuerySchema } from "./zalo.schema"

const COUNT_MAX = 10

/** A message with the chat it stands in. */
interface Line {
    readonly chat: ZaloConversation
    readonly message: ZaloMessage
}

/** One end of a message, as the lists name it. */
interface End {
    readonly id: string
    readonly name: string
    readonly avatar: string
}

// Zalo documents `user_id` as a number, and nineteen digits do not survive one: they are read as text
const queryOf = (request: SimulationRequest) => {
    const text = (request.query.get("data") ?? "").replace(/("user_id"\s*:\s*)(\d+)/u, '$1"$2"')
    return parsedText(text, zaloMessageListQuerySchema)
}

/** The type and the fields that come with it. */
const contentOf = ({ kind, text, title, url, fileName, location }: ZaloMessage): Record<string, unknown> => {
    const message = title ?? text ?? ""
    const address = url ?? ""
    if (kind === "image") return { type: "photo", message, url: address, thumb: address, description: message }
    if (kind === "sticker") return { type: "sticker", message, url: address }
    // guess: Zalo says that the text holds both numbers, not how
    if (kind === "location" && location !== null)
        return {
            type: "location",
            message,
            location: JSON.stringify({
                longitude: String(location.longitude),
                latitude: String(location.latitude),
            }),
        }
    // guess: Zalo names no type for a file or a card, and a link is the nearest it has
    if (kind === "file") return { type: "link", message: fileName ?? message, links: [address] }
    if (kind === "request") return { type: "link", message, links: [address] }
    return { type: "text", message }
}

const accountEnd = ({ state, place, pictureUrl }: SimulationContext<ZaloStore>): End => {
    const logo = place?.logo ?? null
    return { id: state.account.id, name: state.account.name, avatar: logo === null ? "" : pictureUrl(logo) }
}

const rowOf = (context: SimulationContext<ZaloStore>, { chat, message }: Line): Record<string, unknown> => {
    const isCustomers = message.from === "customer"
    const profile = context.profiles.find(({ id }) => id === chat.profileId)
    const customer: End = { id: chat.userId, name: profile?.name ?? "", avatar: "" }
    const account = accountEnd(context)
    const [from, to] = isCustomers ? [customer, account] : [account, customer]
    const isShared = context.settings.values.listSharesMessageId !== "false"
    return {
        src: isCustomers ? 1 : 0,
        time: Date.parse(message.at),
        ...contentOf(message),
        message_id: isShared ? message.id : zaloListedId(message.id),
        from_id: from.id,
        to_id: to.id,
        from_display_name: from.name,
        from_avatar: from.avatar,
        to_display_name: to.name,
        to_avatar: to.avatar,
    }
}

/** The messages of these chats, the newest first. */
const newestFirst = (chats: ReadonlyArray<ZaloConversation>): ReadonlyArray<Line> =>
    chats
        .flatMap((chat) => chat.messages.map((message) => ({ chat, message })))
        .toSorted((a, b) => Date.parse(a.message.at) - Date.parse(b.message.at))
        .toReversed()

/** A page of the messages of the chats that are asked for; null when there is no such customer. */
const listOf =
    (chatsOf: (state: ZaloStore, userId: string | undefined) => ReadonlyArray<ZaloConversation> | null): ZaloWork =>
    (request, context) => {
        if (context.settings.values.listTooFast === "true")
            return zaloError(-32, "Your application reached limit call api")
        const query = queryOf(request)
        if (!query) return zaloError(-201, "data is invalid!")
        // guess: Zalo says at most ten and not what it answers to more
        if (query.count > COUNT_MAX) return zaloError(-210, "Parameter exceeds allowable limit")
        const chats = chatsOf(context.state, query.user_id)
        if (!chats) return zaloError(-201, "user_id is invalid!")
        const page = newestFirst(chats).slice(query.offset, query.offset + query.count)
        return zaloOk(page.map((line) => rowOf(context, line)))
    }

const everyChat = listOf((state) => state.conversations)

const oneChat = listOf((state, userId) => {
    const chat = state.conversations.find((candidate) => candidate.userId === userId)
    return chat === undefined ? null : [chat]
})

/** The last messages of the account, both ways: of every chat, and of one customer. */
export const ZALO_RECENT_ROUTES: ReadonlyArray<SimulationRoute<ZaloStore>> = [
    zaloRoute("GET", "/v2.0/oa/listrecentchat", everyChat),
    zaloRoute("GET", "/v2.0/oa/conversation", oneChat),
]
