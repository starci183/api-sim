import { KIOTVIET_MESSAGES } from "./messages/kiotviet.messages"

/** One made-up text of the store, by its key. */
export const kiotvietWords = (key: string): string => KIOTVIET_MESSAGES.vi[key] ?? ""

const OFFSET_MS = 7 * 3_600_000

/** An instant as KiotViet writes it on its page: seven decimals and the offset of Vietnam. */
export const kiotvietTime = (iso: string): string =>
    `${new Date(Date.parse(iso) + OFFSET_MS).toISOString().slice(0, 19)}.0000000+07:00`
