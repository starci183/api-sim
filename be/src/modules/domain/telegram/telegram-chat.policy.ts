import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { badRequest, refusal } from "./telegram-answer.policy"
import { personUser, telegramUserId } from "./telegram-identity.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { textParam, type TelegramParams } from "./telegram-params.policy"
import type { TelegramBot, TelegramChat, TelegramMessage } from "./telegram.contracts"

/** How many messages a chat keeps, the newest. */
export const MESSAGES_KEPT = 200

/** The highest message number the bot started with; its next message goes on from there. */
const highestNumber = ({ chats }: TelegramBot): number =>
    chats.flatMap(({ messages }) => messages).reduce((highest, { id }) => Math.max(highest, Number(id)), 0)

/** What a new message is made of. */
export type TelegramMessageDraft = Pick<TelegramMessage, "profileId"> &
    Partial<Omit<TelegramMessage, "id" | "at" | "editedAt" | "profileId">>

/** A chat as the Bot API names it on a message. */
export interface TelegramChatBody {
    /** Negative for a group. */
    readonly id: number
    /** `private` or `group`. */
    readonly type: string
    /** The name of a group. */
    readonly title?: string
    /** The person of a private chat. */
    readonly first_name?: string
    /** Their user name. */
    readonly username?: string
}

/** A chat as the Bot API names it on a message. */
export const chatBody = (chat: TelegramChat, profiles: ReadonlyArray<SimulationProfile>): TelegramChatBody => {
    const id = Number(chat.id)
    if (chat.profileId === null) return { id, title: chat.name, type: chat.type }
    const { first_name, username } = personUser(chat.profileId, profiles)
    return { id, first_name, username, type: chat.type }
}

/** An empty chat with the bot in it. */
export const newChat = (
    chat: Pick<TelegramChat, "id" | "type" | "name" | "profileId" | "memberIds">,
    messages: Array<TelegramMessage> = [],
): TelegramChat => ({ ...chat, botStatus: "member", keyboard: null, forceReply: null, chatAction: null, messages })

/** The private chat of a person, or undefined before they opened the bot. */
export const privateChat = ({ chats }: TelegramBot, profileId: string): TelegramChat | undefined =>
    chats.find((chat) => chat.profileId === profileId)

/** The private chat of a person, opened when there is none. */
export const openedChat = ({ state }: TelegramContext, profileId: string): TelegramChat => {
    const known = privateChat(state, profileId)
    if (known) return known
    const made = newChat({
        id: telegramUserId(profileId),
        type: "private",
        name: "",
        profileId,
        memberIds: [profileId],
    })
    state.chats.push(made)
    // the array may be watched by a reader, so the kept object is the one inside it
    return made
}

/** Adds a message to a chat; what the bot said it was doing ends with its message. */
export const addMessage = (
    context: TelegramContext,
    chat: TelegramChat,
    draft: TelegramMessageDraft,
): TelegramMessage => {
    const message: TelegramMessage = {
        text: "",
        entities: [],
        photo: null,
        document: null,
        replyToId: null,
        buttons: [],
        service: null,
        isSeen: true,
        ...draft,
        id: String(context.nextNumber("message", highestNumber(context.state))),
        at: context.now().toISOString(),
        editedAt: null,
    }
    chat.messages = [...chat.messages, message].slice(-MESSAGES_KEPT)
    if (draft.profileId === null) chat.chatAction = null
    return message
}

/** The chat the `chat_id` parameter names. */
export const chatParam = (params: TelegramParams, { state }: TelegramContext): TelegramChat => {
    const id = textParam(params, "chat_id").trim()
    if (id === "") throw badRequest("chat_id is empty")
    const chat = state.chats.find((candidate) => candidate.id === id)
    if (!chat) throw badRequest("chat not found")
    return chat
}

/** The same chat for a call that writes to it: the bot must be able to. */
export const writableChat = (params: TelegramParams, context: TelegramContext): TelegramChat => {
    const chat = chatParam(params, context)
    if (chat.botStatus === "kicked") throw refusal(403, "Forbidden: bot was blocked by the user")
    if (chat.botStatus === "left") throw refusal(403, "Forbidden: bot is not a member of the group chat")
    return chat
}
