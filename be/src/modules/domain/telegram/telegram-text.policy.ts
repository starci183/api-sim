import { badRequest } from "./telegram-answer.policy"
import { trimmed, withFound, type TelegramFormatted } from "./telegram-entity.policy"
import { readHtml } from "./telegram-html.policy"
import { readMarkdown, readMarkdownV2 } from "./telegram-markdown.policy"
import { jsonParam, textParam, type TelegramParams } from "./telegram-params.policy"
import { telegramEntitiesSchema } from "./telegram.schema"
import { TELEGRAM_CAPTION_MAX, TELEGRAM_TEXT_MAX } from "./telegram.templates"

const READERS: ReadonlyMap<string, (source: string) => TelegramFormatted> = new Map([
    ["html", readHtml],
    ["markdownv2", readMarkdownV2],
    ["markdown", readMarkdown],
])

/** The text as the app formats it: with a parse mode, or with entities of its own, which then win. */
const formatted = (params: TelegramParams, name: "text" | "caption"): TelegramFormatted => {
    const source = textParam(params, name)
    const given = jsonParam(params, name === "text" ? "entities" : "caption_entities", telegramEntitiesSchema)
    if (given !== null) {
        const inside = given.filter(({ offset, length }) => offset + length <= source.length)
        return { text: source, entities: inside }
    }
    const mode = textParam(params, "parse_mode")
    if (mode === "") return { text: source, entities: [] }
    const read = READERS.get(mode.toLowerCase())
    if (!read) throw badRequest("unsupported parse_mode")
    return read(source)
}

const readyText = (params: TelegramParams, name: "text" | "caption"): TelegramFormatted =>
    withFound(trimmed(formatted(params, name)))

/** The words of a text message; there must be some, and not too many. */
export const messageText = (params: TelegramParams): TelegramFormatted => {
    const ready = readyText(params, "text")
    if (ready.text === "") throw badRequest("message text is empty")
    if (ready.text.length > TELEGRAM_TEXT_MAX) throw badRequest("message is too long")
    return ready
}

/** The caption of a picture or a file; it may be empty. */
export const captionText = (params: TelegramParams): TelegramFormatted => {
    const ready = readyText(params, "caption")
    if (ready.text.length > TELEGRAM_CAPTION_MAX) throw badRequest("message caption is too long")
    return ready
}
