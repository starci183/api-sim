import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { ZaloConversation } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { jsonOf } from "./zalo-body.policy"
import { addMessage, type ZaloDraft } from "./zalo-chat.policy"
import { messageEvent } from "./zalo-event.policy"
import { infoRequest, textWithButtons } from "./zalo-interactive.policy"
import { zaloRoute } from "./zalo-route.policy"
import { fileUrl } from "./zalo-upload.policy"
import { zaloSendSchema, type ZaloContentBody } from "./zalo.schema"
import { ZALO_REPLY_MS, ZALO_REPLY_QUOTA, ZALO_STICKERS, ZALO_WINDOW_MS } from "./zalo.templates"

const TEXT_LIMIT = 2000

/** What the account sends, without who it is from. */
type Outgoing = Omit<ZaloDraft, "from" | "location">

const plain: Outgoing = { kind: "text", text: null, url: null, fileName: null }

const media = (context: SimulationContext<ZaloStore>, content: ZaloContentBody): Outgoing | SimulationResponse => {
    const element = content.attachment?.payload.elements?.[0]
    const id = element?.attachment_id ?? ""
    const text = content.text ?? null
    if (element?.media_type === "sticker")
        return ZALO_STICKERS.includes(id)
            ? { ...plain, kind: "sticker", text, url: fileUrl(context, id) }
            : zaloError(-201, "attachment_id is invalid!")
    if (element?.media_type !== "image") return zaloError(-201, "media_type is invalid!")
    if (element.url !== undefined) return { ...plain, kind: "image", text, url: element.url }
    const found = context.state.uploads.some((upload) => upload.id === id && upload.kind === "image")
    return found
        ? { ...plain, kind: "image", text, url: fileUrl(context, id) }
        : zaloError(-100, "attachment_id was expired")
}

/** The message a body asks for, or the refusal. */
const outgoing = (context: SimulationContext<ZaloStore>, content: ZaloContentBody): Outgoing | SimulationResponse => {
    const { text, attachment } = content
    if ((text?.length ?? 0) > TEXT_LIMIT) return zaloError(-210, "Parameter exceeds allowable limit")
    if (!attachment) return text ? { ...plain, text } : zaloError(-201, "message is invalid!")
    if (attachment.type === "template") {
        const { template_type: template, buttons } = attachment.payload
        if (template === "media") return media(context, content)
        if (template === "request_user_info") return infoRequest(content)
        if (template === undefined && buttons !== undefined) return textWithButtons(context, content)
    }
    if (attachment.type !== "file") return zaloError(-233, "message type is invalid or not support")
    const id = attachment.payload.token ?? ""
    const file = context.state.uploads.find((upload) => upload.id === id && upload.kind === "file")
    return file
        ? { ...plain, kind: "file", url: fileUrl(context, id), fileName: file.name }
        : zaloError(-201, "token is invalid!")
}

/** The consultation window: seven days after the customer last wrote or followed. */
const closed = (chat: ZaloConversation, now: number): SimulationResponse | null => {
    if (chat.lastCustomerAt === null)
        return chat.following
            ? zaloError(-232, "User has not interacted with the OA, or the last interaction has expired")
            : zaloError(-213, "User has not followed OA")
    return now - Date.parse(chat.lastCustomerAt) > ZALO_WINDOW_MS
        ? zaloError(-230, "User has not interacted with the OA in the past 7 days")
        : null
}

/** The free replies left, shown while the first window of 48 hours is open. */
const quotaOf = (chat: ZaloConversation, now: number): Record<string, unknown> => {
    const since = Date.parse(chat.lastCustomerAt ?? "")
    if (now - since > ZALO_REPLY_MS) return {}
    const used = chat.messages.filter((message) => message.from === "oa" && Date.parse(message.at) >= since).length
    const remain = String(Math.max(0, ZALO_REPLY_QUOTA - used))
    return { quota: { quota_type: "reply", remain, total: String(ZALO_REPLY_QUOTA) } }
}

const send = (request: SimulationRequest, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const body = jsonOf(request, zaloSendSchema)
    if (!body) return zaloError(-201, "recipient or message is invalid!")
    const chat = context.state.conversations.find((candidate) => candidate.userId === body.recipient.user_id)
    if (!chat) return zaloError(-201, "user_id is invalid!")
    const now = context.now().getTime()
    const refused = closed(chat, now)
    if (refused) return refused
    const asked = outgoing(context, body.message)
    if ("status" in asked) return asked
    const draft: ZaloDraft = { ...asked, from: "oa", location: null }
    const message = addMessage(context, chat, draft, (made) => messageEvent(context, chat, made))
    return zaloOk({
        message_id: message.id,
        user_id: chat.userId,
        sent_time: String(now),
        ...quotaOf(chat, now),
    })
}

/** `POST /v3.0/oa/message/cs`. */
export const ZALO_MESSAGE_ROUTE: SimulationRoute<ZaloStore> = zaloRoute("POST", "/v3.0/oa/message/cs", send)
