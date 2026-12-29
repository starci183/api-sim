import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.shop": "Tiệm Mẫu",
}

/** Display text of the SePay codes: each error carries its own plain sentence in `message`. */
export const SEPAY_MESSAGES: MessageBundle = {
    vi: { "errors.SEPAY_INPUT_INVALID": "{{message}}", ...SEED },
    en: { "errors.SEPAY_INPUT_INVALID": "{{message}}", ...SEED },
}
