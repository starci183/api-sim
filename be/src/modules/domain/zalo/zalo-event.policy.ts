import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { ZaloConversation, ZaloMessage, ZaloTemplateMessage } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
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
    if (message.kind === "sticker") return { type: "sticker", payload: { id: url.split("/").pop() ?? "", url } }
    if (message.kind === "file") return { type: "file", payload: { url, name: message.fileName ?? "" } }
    if (message.kind !== "location" || !message.location) return null
    const { latitude, longitude } = message.location
    const coordinates = { latitude: String(latitude), longitude: String(longitude) }
    return { type: "location", payload: { coordinates } }
}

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
    return emit(context, `${mine ? "user" : "oa"}_send_${message.kind}`, {
        user_id_by_app: zaloUserId("app", chat.profileId, context.shop.id),
        sender: mine ? customer : account,
        recipient: mine ? account : customer,
        message: {
            msg_id: message.id,
            ...(message.text === null ? {} : { text: message.text }),
            ...(carried ? { attachments: [carried] } : {}),
        },
    })
}

/** The customer has read these messages of the account. */
export const seenEvent = (
    context: SimulationContext<ZaloStore>,
    chat: ZaloConversation,
    messageIds: ReadonlyArray<string>,
): SimulationDeliveryId =>
    emit(context, "user_seen_message", {
        user_id_by_app: zaloUserId("app", chat.profileId, context.shop.id),
        sender: { id: chat.userId },
        recipient: { id: context.state.account.id },
        message: { msg_ids: messageIds },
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
