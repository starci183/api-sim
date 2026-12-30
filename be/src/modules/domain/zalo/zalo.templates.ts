/** The shop whose ids are the fixed ones of the sample. */
export const ZALO_SAMPLE_SHOP = "tiem-mau"

/** The sample Official Account id. */
export const ZALO_OA_ID = "4000000000000000001"

/** The templates a day may send; guess: the real quota depends on the account. */
export const ZALO_DAILY_QUOTA = 500

const FACE = '<circle cx="60" cy="60" r="50" fill="#ffd34d"/>'
const HEART = '<path d="M60 104C22 78 12 60 12 42a24 24 0 0 1 48-8 24 24 0 0 1 48 8c0 18-10 36-48 62z" fill="#ff5a6e"/>'

/** What each sticker shows, in a box of 120: drawn for api-sim, none of them is Zalo's. */
export const ZALO_STICKER_SHAPES: ReadonlyMap<string, string> = new Map([
    [
        "sticker-smile",
        `${FACE}<circle cx="43" cy="51" r="5" fill="#5b3b00"/><circle cx="77" cy="51" r="5" fill="#5b3b00"/><path d="M36 70c8 20 40 20 48 0" fill="none" stroke="#5b3b00" stroke-width="5" stroke-linecap="round"/>`,
    ],
    [
        "sticker-thanks",
        `${HEART}<circle cx="46" cy="50" r="4.5" fill="#5b0f1a"/><circle cx="74" cy="50" r="4.5" fill="#5b0f1a"/><path d="M48 63c5 8 19 8 24 0" fill="none" stroke="#5b0f1a" stroke-width="4.5" stroke-linecap="round"/>`,
    ],
    [
        "sticker-ok",
        `<circle cx="60" cy="60" r="50" fill="#36c275"/><path d="M36 62l17 17 32-36" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
    ],
])

/** The sticker ids the simulator serves as plain drawings. */
export const ZALO_STICKERS: ReadonlyArray<string> = [...ZALO_STICKER_SHAPES.keys()]

/** How long a customer's last message keeps the free reply window open. */
export const ZALO_REPLY_MS: number = 48 * 60 * 60 * 1000

/** How long after the last message a consultation message may still go out. */
export const ZALO_WINDOW_MS: number = 7 * 24 * 60 * 60 * 1000

/** The free replies inside the first window. */
export const ZALO_REPLY_QUOTA = 8
