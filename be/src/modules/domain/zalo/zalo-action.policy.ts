import type { SimulationAction, SimulationContext } from "@modules/platform/simulation"
import type { ZaloConversation } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { ZALO_MESSAGES } from "./messages/zalo.messages"
import { addMessage, conversationOf } from "./zalo-chat.policy"
import { customerDraft } from "./zalo-customer.policy"
import { press, read, readAll, sent, shareInfo } from "./zalo-answering.policy"
import { deliveredEvent, followEvent, messageEvent } from "./zalo-event.policy"
import { zaloInput, zaloRefused } from "./zalo-input.policy"
import {
    zaloDeliveredSchema,
    zaloFollowSchema,
    zaloMessageSchema,
    zaloPressSchema,
    zaloReadSchema,
    zaloShareInfoSchema,
    zaloSignInSchema,
} from "./zalo.schema"

// the documented life of a code
const CODE_LIFETIME_MS = 10 * 60 * 1000
const CODE_HEX = 48

const signIn = (input: unknown, context: SimulationContext<ZaloStore>) => {
    const { requestId, allow } = zaloInput(input, zaloSignInSchema, '{"requestId": text, "allow": true or false}')
    const pending = context.state.signInRequests.find((candidate) => candidate.id === requestId)
    if (!pending) throw zaloRefused("This permission page is no longer open.")
    const target = new URL(pending.redirectUri)
    if (allow) {
        const code = context.randomHex(CODE_HEX)
        const expiresAt = new Date(context.now().getTime() + CODE_LIFETIME_MS).toISOString()
        context.state.codes.push({ code, codeChallenge: pending.codeChallenge, expiresAt })
        target.searchParams.set("code", code)
        target.searchParams.set("oa_id", context.state.account.id)
    }
    // guess: what a refusal carries back is not documented
    else target.searchParams.set("error", "access_denied")
    if (pending.state !== null) target.searchParams.set("state", pending.state)
    context.state.signInRequests = context.state.signInRequests.filter((candidate) => candidate !== pending)
    return { deliveryIds: [], result: { redirectTo: target.toString() } }
}

const knownChat = (context: SimulationContext<ZaloStore>, profileId: string): ZaloConversation => {
    if (!context.profiles.some((profile) => profile.id === profileId)) throw zaloRefused("There is no such profile.")
    return conversationOf(context, profileId)
}

const messages = (input: unknown, context: SimulationContext<ZaloStore>) => {
    const shape = '{"profileId": text, "kind"?: text|image|sticker|file|location, "text"?: text, "picture"?: data URL}'
    const body = zaloInput(input, zaloMessageSchema, shape)
    const chat = knownChat(context, body.profileId)
    const draft = customerDraft(context, body)
    const seen = readAll(context, chat)
    chat.lastCustomerAt = context.now().toISOString()
    const message = addMessage(context, chat, draft, (made) => messageEvent(context, chat, made))
    return { deliveryIds: sent([seen, message.deliveryId]), result: message }
}

const follow = (input: unknown, context: SimulationContext<ZaloStore>) => {
    const shape = '{"profileId": text, "following"?: true or false}'
    const { profileId, following = true } = zaloInput(input, zaloFollowSchema, shape)
    const chat = knownChat(context, profileId)
    if (chat.following === following) return { deliveryIds: [], result: chat }
    chat.following = following
    // guess: following opens the consultation window like a message does
    if (following) chat.lastCustomerAt = context.now().toISOString()
    return { deliveryIds: sent([followEvent(context, chat)]), result: chat }
}

const templateDelivered = (input: unknown, context: SimulationContext<ZaloStore>) => {
    const { messageId } = zaloInput(input, zaloDeliveredSchema, '{"messageId": text}')
    const message = context.state.templateMessages.find((candidate) => candidate.id === messageId)
    if (!message) throw zaloRefused("There is no template message with this id.")
    if (message.deliveredAt !== null) return { deliveryIds: [], result: message }
    message.deliveredAt = context.now().toISOString()
    message.deliveryId = deliveredEvent(context, message)
    return { deliveryIds: sent([message.deliveryId]), result: message }
}

/** What the person at the screen does at Zalo. */
export const ZALO_ACTIONS: ReadonlyArray<SimulationAction<ZaloStore>> = [
    {
        name: "sign-in",
        summary: "The owner of the official account answers the permission page the app opened.",
        input: zaloSignInSchema,
        example: { requestId: "the id of a pending permission page", allow: true },
        run: signIn,
    },
    {
        name: "messages",
        summary: "A customer sends a message to the official account.",
        input: zaloMessageSchema,
        example: { profileId: "p-an", kind: "text", text: ZALO_MESSAGES.vi["example.message"] ?? "" },
        run: messages,
    },
    {
        name: "read",
        summary: "A customer sees what the official account sent, without writing back.",
        input: zaloReadSchema,
        example: { profileId: "p-an" },
        run: read,
    },
    {
        name: "press",
        summary: "A customer presses a button of a message, which sends its data to the app.",
        input: zaloPressSchema,
        example: { profileId: "p-an", buttonId: "the id of a button under a message the app sent" },
        run: press,
    },
    {
        name: "share-info",
        summary: "A customer fills in the card that asks for their information.",
        input: zaloShareInfoSchema,
        example: {
            profileId: "p-an",
            messageId: "the id of a card the app sent",
            name: ZALO_MESSAGES.vi["example.name"] ?? "",
            phone: "84900000001",
            address: ZALO_MESSAGES.vi["example.address"] ?? "",
            ward: ZALO_MESSAGES.vi["example.ward"] ?? "",
            city: ZALO_MESSAGES.vi["example.city"] ?? "",
        },
        run: shareInfo,
    },
    {
        name: "follow",
        summary: "A customer follows or unfollows the official account.",
        input: zaloFollowSchema,
        example: { profileId: "p-an", following: false },
        run: follow,
    },
    {
        name: "template-delivered",
        summary: "A template message reaches the phone, and Zalo reports it.",
        input: zaloDeliveredSchema,
        example: { messageId: "the id of a template message the app sent" },
        run: templateDelivered,
    },
]
