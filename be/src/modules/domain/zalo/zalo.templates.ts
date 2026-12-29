/** The shop whose ids are the fixed ones of the sample. */
export const ZALO_SAMPLE_SHOP = "tiem-mau"

/** The sample Official Account id. */
export const ZALO_OA_ID = "4000000000000000001"

/** The templates a day may send; guess: the real quota depends on the account. */
export const ZALO_DAILY_QUOTA = 500

/** The sticker ids the simulator serves as plain drawings. */
export const ZALO_STICKERS: ReadonlyArray<string> = ["sticker-smile", "sticker-thanks", "sticker-ok"]

/** How long a customer's last message keeps the free reply window open. */
export const ZALO_REPLY_MS: number = 48 * 60 * 60 * 1000

/** How long after the last message a consultation message may still go out. */
export const ZALO_WINDOW_MS: number = 7 * 24 * 60 * 60 * 1000

/** The free replies inside the first window. */
export const ZALO_REPLY_QUOTA = 8
