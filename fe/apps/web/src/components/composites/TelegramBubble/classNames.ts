import type { TelegramMark } from "@/modules/types"

/** The parts of one message, painted by `telegram-phone.fragment.css`. */
export const TELEGRAM_BUBBLE = {
    bubble: "telegram-phone__bubble",
    photo: "telegram-phone__photo",
    file: "telegram-phone__file",
    fileMark: "telegram-phone__file-mark",
    fileName: "telegram-phone__file-name",
    fileSize: "telegram-phone__file-size",
    words: "telegram-phone__words",
    link: "telegram-phone__link",
    meta: "telegram-phone__meta",
} as const

/** How each mark of a text looks. */
export const TELEGRAM_MARKS: Readonly<Record<TelegramMark, string>> = {
    bold: "telegram-phone__bold",
    italic: "telegram-phone__italic",
    underline: "telegram-phone__underline",
    strike: "telegram-phone__strike",
    code: "telegram-phone__code",
    spoiler: "telegram-phone__spoiler",
    cite: "telegram-phone__cite",
}
