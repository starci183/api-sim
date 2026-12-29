import { isRecord } from "@modules/platform/primitives"
import { badRequest } from "./telegram-answer.policy"
import { jsonParam, parsedJson, type TelegramParams } from "./telegram-params.policy"
import type { TelegramButton, TelegramReplyKeyboard } from "./telegram.contracts"
import { telegramMarkupSchema, type TelegramInlineButtonBody, type TelegramMarkupBody } from "./telegram.schema"

const DATA_MAX = 64

/** What a `reply_markup` asks for. */
export interface TelegramMarkup {
    /** The inline buttons without the id of their message, which is not known yet. */
    readonly buttons: ReadonlyArray<TelegramButtonDraft>
    /** A reply keyboard to show; null when none was sent. */
    readonly keyboard: TelegramReplyKeyboard | null
    /** True takes the reply keyboard away. */
    readonly isRemoving: boolean
    /** The grey words of the reply it asks for; null when it asks for none. */
    readonly forceReply: string | null
}

/** One button before its message has an id. */
export type TelegramButtonDraft = Omit<TelegramButton, "id">

/** One button as the Bot API writes it. */
export type TelegramButtonBody = Readonly<Record<string, unknown>>

/** An inline keyboard as the Bot API writes it. */
export interface TelegramInlineKeyboard {
    /** Row after row. */
    readonly inline_keyboard: ReadonlyArray<ReadonlyArray<TelegramButtonBody>>
}

type Action = Pick<TelegramButton, "kind" | "value">

const NONE: TelegramMarkup = { buttons: [], keyboard: null, isRemoving: false, forceReply: null }

const actionOf = (button: TelegramInlineButtonBody): Action => {
    const { text: _text, style: _style, callback_data: data, url, copy_text: copy, ...others } = button
    if (data !== undefined) {
        const bytes = Buffer.byteLength(data, "utf8")
        if (bytes === 0 || bytes > DATA_MAX) throw badRequest("callback_data takes 1 to 64 bytes")
        return { kind: "callback", value: data }
    }
    if (url !== undefined) return { kind: "url", value: url }
    if (copy !== undefined) return { kind: "copy", value: copy.text }
    if (Object.keys(others).length > 0) return { kind: "other", value: JSON.stringify(others) }
    throw badRequest("an inline keyboard button needs exactly one action beside its text")
}

const inlineButtons = (rows: NonNullable<TelegramMarkupBody["inline_keyboard"]>): Array<TelegramButtonDraft> =>
    rows
        .filter((row) => row.length > 0)
        .flatMap((buttons, row) =>
            buttons.map((button, column) => {
                if (button.text.trim() === "") throw badRequest("an inline keyboard button needs a text")
                return { row, column, text: button.text, ...actionOf(button), style: button.style ?? null }
            }),
        )

const replyKeyboard = (body: TelegramMarkupBody): TelegramReplyKeyboard => ({
    rows: (body.keyboard ?? [])
        .map((row) => row.map((button) => (typeof button === "string" ? button : button.text)))
        .filter((row) => row.length > 0),
    isResized: body.resize_keyboard ?? false,
    isOneTime: body.one_time_keyboard ?? false,
    isPersistent: body.is_persistent ?? false,
    placeholder: body.input_field_placeholder ?? "",
})

/** Reads the `reply_markup` parameter. */
export const markupParam = (params: TelegramParams): TelegramMarkup => {
    const body = jsonParam(params, "reply_markup", telegramMarkupSchema)
    if (body === null) return NONE
    if (body.inline_keyboard) return { ...NONE, buttons: inlineButtons(body.inline_keyboard) }
    if (body.keyboard) return { ...NONE, keyboard: replyKeyboard(body) }
    if (body.remove_keyboard) return { ...NONE, isRemoving: true }
    if (body.force_reply) return { ...NONE, forceReply: body.input_field_placeholder ?? "" }
    return NONE
}

/** The buttons under a message that now has an id. */
export const placedButtons = (
    messageId: string,
    drafts: ReadonlyArray<TelegramButtonDraft>,
): ReadonlyArray<TelegramButton> =>
    drafts.map((draft) => ({ id: `${messageId}.${draft.row}.${draft.column}`, ...draft }))

const actionBody = ({ kind, value }: TelegramButton): TelegramButtonBody => {
    if (kind === "callback") return { callback_data: value }
    if (kind === "url") return { url: value }
    if (kind === "copy") return { copy_text: { text: value } }
    const others = parsedJson(value)
    return isRecord(others) ? others : {}
}

const buttonBody = (button: TelegramButton): TelegramButtonBody => ({
    text: button.text,
    ...actionBody(button),
    ...(button.style === null ? {} : { style: button.style }),
})

/** The buttons of a message as the Bot API writes them, row after row. */
export const inlineKeyboard = (buttons: ReadonlyArray<TelegramButton>): TelegramInlineKeyboard => ({
    inline_keyboard: [...new Set(buttons.map(({ row }) => row))].map((row) =>
        buttons.filter((button) => button.row === row).map((button) => buttonBody(button)),
    ),
})
