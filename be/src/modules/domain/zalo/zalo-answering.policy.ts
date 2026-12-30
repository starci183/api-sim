import { ZaloErrorCode } from "./errors/zalo.error"
import type { SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import type { ZaloButton, ZaloConversation, ZaloSharedInfo } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { addMessage } from "./zalo-chat.policy"
import { messageEvent, seenEvent, submitInfoEvent } from "./zalo-event.policy"
import { zaloInput, zaloRefused } from "./zalo-input.policy"
import { zaloPressSchema, zaloReadSchema, zaloShareInfoSchema } from "./zalo.schema"

/** The webhooks an action caused, without those that were not queued. */
export const sent = (ids: ReadonlyArray<string | null>): Array<string> => ids.filter((id): id is string => id !== null)

/** Marks what the account wrote as seen, once: only the app under test writes for the account. */
export const readAll = (context: SimulationContext<ZaloStore>, chat: ZaloConversation): string | null => {
    const unseen = chat.messages.filter((message) => message.from === "oa" && message.seenAt === null)
    if (unseen.length === 0) return null
    for (const message of unseen) message.seenAt = context.now().toISOString()
    return seenEvent(
        context,
        chat,
        unseen.map((message) => message.id),
    )
}

/** The chat that is there already: reading or pressing opens none. */
const openChat = (context: SimulationContext<ZaloStore>, profileId: string): ZaloConversation | undefined => {
    if (!context.profiles.some((profile) => profile.id === profileId))
        throw zaloRefused("There is no such profile.", ZaloErrorCode.ProfileMissing)
    return context.state.conversations.find((chat) => chat.profileId === profileId)
}

const isQuery = ({ type }: ZaloButton): boolean => type === "oa.query.show" || type === "oa.query.hide"

/** `read`: the customer looks at the chat and writes nothing. */
export const read = (input: unknown, context: SimulationContext<ZaloStore>): SimulationActionResult => {
    const { profileId } = zaloInput(input, zaloReadSchema, '{"profileId": text}')
    const chat = openChat(context, profileId)
    return { deliveryIds: sent([chat === undefined ? null : readAll(context, chat)]), result: { profileId } }
}

/** `press`: a query button sends its data as a message of the customer; what opens on the phone tells Zalo nothing. */
export const press = (input: unknown, context: SimulationContext<ZaloStore>): SimulationActionResult => {
    const { profileId, buttonId } = zaloInput(input, zaloPressSchema, '{"profileId": text, "buttonId": text}')
    const chat = openChat(context, profileId)
    const button = chat?.messages.flatMap((message) => message.buttons ?? []).find(({ id }) => id === buttonId)
    if (chat === undefined || button === undefined)
        throw zaloRefused("This customer has no such button.", ZaloErrorCode.ButtonMissing)
    if (!isQuery(button))
        throw zaloRefused(
            "This button opens something on the phone; Zalo reports nothing of it.",
            ZaloErrorCode.ButtonSilent,
        )
    const seen = readAll(context, chat)
    chat.lastCustomerAt = context.now().toISOString()
    const message = addMessage(
        context,
        chat,
        {
            from: "customer",
            kind: "text",
            text: button.data,
            url: null,
            fileName: null,
            location: null,
            ...(button.type === "oa.query.hide" ? { hidden: true } : {}),
        },
        (made) => messageEvent(context, chat, made),
    )
    return { deliveryIds: sent([seen, message.deliveryId]), result: message }
}

/** `share-info`: the customer fills in the card and sends it, once. */
export const shareInfo = (input: unknown, context: SimulationContext<ZaloStore>): SimulationActionResult => {
    const shape =
        '{"profileId", "messageId", "name", "phone", "address", "ward", "city": text, "birthday"?: dd/MM/yyyy, "gender"?: male|female}'
    const body = zaloInput(input, zaloShareInfoSchema, shape)
    const chat = openChat(context, body.profileId)
    const card = chat?.messages.find(({ id, kind }) => id === body.messageId && kind === "request")
    if (chat === undefined || card === undefined)
        throw zaloRefused("This customer has no such card.", ZaloErrorCode.CardMissing)
    if (typeof card.answeredAt === "string")
        throw zaloRefused("This card has its answer already.", ZaloErrorCode.CardAnswered)
    const { name, phone, city, ward, address, birthday = null, gender = null } = body
    const info: ZaloSharedInfo = { name, phone, city, ward, address, birthday, gender }
    const seen = readAll(context, chat)
    card.answeredAt = context.now().toISOString()
    chat.lastCustomerAt = card.answeredAt
    chat.sharedInfo = info
    return { deliveryIds: sent([seen, submitInfoEvent(context, chat, info)]), result: info }
}
