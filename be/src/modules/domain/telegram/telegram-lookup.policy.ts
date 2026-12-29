import { badRequest, type TelegramResult } from "./telegram-answer.policy"
import { chatBody, chatParam } from "./telegram-chat.policy"
import { oldPhotoOf, oldPhotoPath } from "./telegram-file.policy"
import { botUser, personUser, telegramUserId, type TelegramOwner, type TelegramUser } from "./telegram-identity.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { textParam, type TelegramParams } from "./telegram-params.policy"
import type { TelegramChat, TelegramFile } from "./telegram.contracts"

/** A person or the bot in a chat, as the Bot API writes it. */
export interface TelegramMemberBody {
    /** `creator`, `member`, `left` or `kicked`. */
    readonly status: string
    /** Who. */
    readonly user: TelegramUser
    /** Only on a creator. */
    readonly is_anonymous?: boolean
    /** Only on somebody kicked; 0 is for ever. */
    readonly until_date?: number
}

/** The bot in a chat with one status. */
export const botMember = (owner: TelegramOwner, status: TelegramChat["botStatus"]): TelegramMemberBody => ({
    user: botUser(owner),
    status,
    ...(status === "kicked" ? { until_date: 0 } : {}),
})

const getMe = (_params: TelegramParams, context: TelegramContext): TelegramResult => ({
    result: {
        ...botUser(context),
        can_join_groups: true,
        can_read_all_group_messages: context.settings.values.privacyMode !== "true",
        supports_inline_queries: false,
        can_connect_to_business: false,
        has_main_web_app: false,
        has_topics_enabled: false,
        allows_users_to_create_topics: false,
        has_topic_sidebar: false,
        can_manage_bots: false,
        supports_guest_queries: false,
        supports_join_request_queries: false,
    },
})

const getChat = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const chat = chatParam(params, context)
    return {
        result: {
            ...chatBody(chat, context.profiles),
            accent_color_id: 0,
            max_reaction_count: 11,
            accepted_gift_types: {
                unlimited_gifts: false,
                limited_gifts: false,
                unique_gifts: false,
                premium_subscription: false,
                gifts_from_channels: false,
            },
        },
    }
}

const getChatMember = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const chat = chatParam(params, context)
    const id = textParam(params, "user_id").trim()
    if (id === String(botUser(context).id)) return { result: botMember(context, chat.botStatus) }
    const person = context.profiles.find((profile) => telegramUserId(profile.id) === id)
    if (!person) throw badRequest("user not found")
    const user = personUser(person.id, context.profiles)
    const place = chat.memberIds.indexOf(person.id)
    if (place < 0) return { result: { user, status: "left" } }
    return {
        result:
            chat.type === "group" && place === 0
                ? { user, status: "creator", is_anonymous: false }
                : { user, status: "member" },
    }
}

const getFile = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const id = textParam(params, "file_id")
    const old = oldPhotoOf(context, id)
    // `file_size` is left out: the documentation has it optional, and a file of shops does not say it
    if (old) return { result: { file_id: old.fileId, file_unique_id: old.uniqueId, file_path: oldPhotoPath(old) } }
    const file = context.state.files.find((candidate) => candidate.id === id)
    if (!file) throw badRequest("file not found")
    if (file.content === "")
        throw badRequest("the simulator keeps no bytes of this file: it is over 5 MB, or newer files took its room")
    return { result: { file_id: file.id, file_unique_id: file.uniqueId, file_size: file.size, file_path: file.path } }
}

/** The bytes of a kept file. */
export const fileBytes = ({ content }: TelegramFile): Buffer => Buffer.from(content, "base64")

/** What the bot asks about itself, a chat, a person and a file. */
export const TELEGRAM_LOOKUP_METHODS: TelegramMethodTable = { getMe, getChat, getChatMember, getFile }
