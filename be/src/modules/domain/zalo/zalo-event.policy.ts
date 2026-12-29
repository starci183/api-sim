import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { ZaloConversation, ZaloMessage, ZaloSharedInfo, ZaloTemplateMessage } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { submittedInfo } from "./zalo-interactive.policy"
import { zaloUserId } from "./zalo-secret.policy"

/** Queues an event: the app id and the milliseconds as a string join the fields. */
const emit = (
    context: SimulationContext<ZaloStore>,
    name: string,
    fields: Readonly<Record<string, unknown>>,
): SimulationDeliveryId =>
    context.emit({
        type: name,
        payload: {
            app_id: context.settings.values.appId ?? "",
            ...fields,
            event_name: name,
            // part of what Zalo signs, so it is the real time: an app refuses a stamp from the future
            timestamp: String(context.realNow().getTime()),
        },
    })

const attachment = (message: ZaloMessage): Record<string, unknown> | null => {
    const url = message.url ?? ""
    if (message.kind === "image") return { type: "image", payload: { url, thumbnail: url } }
    // guess: the interactive message is listed with links that carry a picture and a description
    if (message.kind === "request")
        return { type: "link", payload: { thumbnail: url, description: message.text ?? "", url: "" } }
    if (message.kind === "sticker") return { type: "sticker", payload: { id: url.split("/").pop() ?? "", url } }
    if (message.kind === "file") return { type: "file", payload: { url, name: message.fileName ?? "" } }
    if (message.kind !== "location" || !message.location) return null
    const { latitude, longitude } = message.location
    const coordinates = { latitude: String(latitude), longitude: String(longitude) }
    return { type: "location", payload: { coordinates } }
}

/** `oa_send_list` is Zalo's name for an interactive message; a text with buttons keeps the name of a text (guess). */
const nameOf = ({ kind }: ZaloMessage): string => (kind === "request" ? "list" : kind)

/** The event of a message: `user_send_*` from the customer, `oa_send_*` from the account. */
export const messageEvent = (
    context: SimulationContext<ZaloStore>,
    chat: ZaloConversation,
    message: ZaloMessage,
): SimulationDeliveryId => {
    const mine = message.from === "customer"
    const account = { id: context.state.account.id }
    const customer = { id: chat.userId }
    const carried = attachment(message)
    return emit(context, `${mine ? "user" : "oa"}_send_${nameOf(message)}`, {
        user_id_by_app: zaloUserId("app", chat.profileId, context.shop.id),
        sender: mine ? customer : account,
        recipient: mine ? account : customer,
        message: {
            msg_id: message.id,
            ...((message.title ?? message.text) === null ? {} : { text: message.title ?? message.text }),
            ...(carried ? { attachments: [carried] } : {}),
        },
    })
}

/** The customer has seen these messages, all sent by the app: Zalo names the account that sent them as the sender. */
export const seenEvent = (
    context: SimulationContext<ZaloStore>,
    chat: ZaloConversation,
    messageIds: ReadonlyArray<string>,
): SimulationDeliveryId =>
    emit(context, "user_seen_message", {
        sender: { id: context.state.account.id },
        recipient: { id: chat.userId },
        message: { msg_ids: messageIds },
    })

/** The customer filled in the card that asked for their information. */
export const submitInfoEvent = (
    context: SimulationContext<ZaloStore>,
    chat: ZaloConversation,
    info: ZaloSharedInfo,
): SimulationDeliveryId =>
    emit(context, "user_submit_info", {
        sender: { id: chat.userId },
        recipient: { id: context.state.account.id },
        info: submittedInfo(info),
    })

/** `follow` or `unfollow`. */
export const followEvent = (context: SimulationContext<ZaloStore>, chat: ZaloConversation): SimulationDeliveryId =>
    emit(context, chat.following ? "follow" : "unfollow", {
        oa_id: context.state.account.id,
        user_id_by_app: zaloUserId("app", chat.profileId, context.shop.id),
        follower: { id: chat.userId },
        source: "oa_profile",
    })

/** The customer's phone received a template message. */
export const deliveredEvent = (
    context: SimulationContext<ZaloStore>,
    sent: ZaloTemplateMessage,
): SimulationDeliveryId =>
    emit(context, "user_received_message", {
        sender: { id: context.state.account.id },
        // guess: the recipient of a phone send is named by the id of the app
        recipient: { id: zaloUserId("app", sent.profileId ?? sent.phone, context.shop.id) },
        message: { delivery_time: String(context.now().getTime()), msg_id: sent.id, tracking_id: sent.trackingId },
    })
