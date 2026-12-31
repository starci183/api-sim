import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { ZaloConversation, ZaloMessage } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloUserId } from "./zalo-secret.policy"

const ID_HEX = 20

/** The chat of a profile, opened the first time it is used. */
export const conversationOf = (context: SimulationContext<ZaloStore>, profileId: string): ZaloConversation => {
    const found = context.state.conversations.find((candidate) => candidate.profileId === profileId)
    if (found) return found
    const opened: ZaloConversation = {
        profileId,
        userId: zaloUserId("oa", profileId, context.shop.id),
        following: false,
        lastCustomerAt: null,
        messages: [],
    }
    context.state.conversations.push(opened)
    return opened
}

/** What a new message holds. */
export type ZaloDraft = Pick<
    ZaloMessage,
    | "from"
    | "kind"
    | "text"
    | "url"
    | "fileName"
    | "location"
    | "title"
    | "buttons"
    | "hidden"
    | "answeredAt"
    | "isSample"
>

/** Adds a message at the end of a chat; its `deliveryId` comes from the notice it causes. */
export const addMessage = (
    context: SimulationContext<ZaloStore>,
    chat: ZaloConversation,
    draft: ZaloDraft,
    announce: (message: ZaloMessage) => string | null,
): ZaloMessage => {
    const message: ZaloMessage = {
        buttons: [],
        ...draft,
        id: context.randomHex(ID_HEX),
        at: context.now().toISOString(),
        seenAt: null,
        deliveryId: null,
    }
    const kept: ZaloMessage = { ...message, deliveryId: announce(message) }
    chat.messages.push(kept)
    return kept
}
