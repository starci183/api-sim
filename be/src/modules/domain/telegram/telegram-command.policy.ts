import { badRequest, type TelegramResult } from "./telegram-answer.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { jsonParam, textParam, type TelegramParams } from "./telegram-params.policy"
import type { TelegramCommandList } from "./telegram.contracts"
import { telegramCommandsSchema, telegramScopeSchema } from "./telegram.schema"

const COMMANDS_MAX = 100
const COMMAND = /^[a-z0-9_]{1,32}$/
const DESCRIPTION_MAX = 256

type Audience = Pick<TelegramCommandList, "scope" | "language">

/** Whose menu a call is about: `chat:<id>` for one chat, the bare name of the scope for the wide ones. */
const audienceOf = (params: TelegramParams, { state }: TelegramContext): Audience => {
    const language = textParam(params, "language_code")
    if (language !== "" && !/^[a-z]{2}$/.test(language)) throw badRequest("language_code takes a two-letter code")
    const scope = jsonParam(params, "scope", telegramScopeSchema)
    if (scope === null) return { scope: "default", language }
    if (!["chat", "chat_administrators", "chat_member"].includes(scope.type)) return { scope: scope.type, language }
    const chatId = String(scope.chat_id ?? "")
    if (!state.chats.some((chat) => chat.id === chatId)) throw badRequest("chat not found")
    const member = scope.type === "chat_member" ? [String(scope.user_id ?? "")] : []
    return { scope: [scope.type, chatId, ...member].join(":"), language }
}

const isFor =
    ({ scope, language }: Audience) =>
    (list: TelegramCommandList): boolean =>
        list.scope === scope && list.language === language

const setMyCommands = (params: TelegramParams, context: TelegramContext): TelegramResult => {
    const { state } = context
    const commands = (jsonParam(params, "commands", telegramCommandsSchema) ?? []).map(({ command, description }) => ({
        command: command.trim().replace(/^\//, ""),
        description: description.trim(),
    }))
    if (commands.length > COMMANDS_MAX) throw badRequest("at most 100 commands can be specified")
    for (const { command, description } of commands) {
        if (!COMMAND.test(command))
            throw badRequest("a command takes 1 to 32 lowercase letters, digits and underscores")
        if (description === "" || description.length > DESCRIPTION_MAX)
            throw badRequest("a command description takes 1 to 256 characters")
    }
    const audience = audienceOf(params, context)
    const others = state.commands.filter((list) => !isFor(audience)(list))
    state.commands = commands.length === 0 ? others : [...others, { ...audience, commands }]
    return { result: true }
}

const getMyCommands = (params: TelegramParams, context: TelegramContext): TelegramResult => ({
    result: context.state.commands.find(isFor(audienceOf(params, context)))?.commands ?? [],
})

/** The menu of the bot. */
export const TELEGRAM_COMMAND_METHODS: TelegramMethodTable = { setMyCommands, getMyCommands }
