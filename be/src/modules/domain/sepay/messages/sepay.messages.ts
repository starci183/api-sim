import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the SePay codes: each error carries its own plain sentence in `message`. */
export const SEPAY_MESSAGES: MessageBundle = {
    vi: {
        "errors.SEPAY_INPUT_INVALID": "{{message}}",
        "errors.SEPAY_ACCOUNT_MISSING": "{{message}}",
        "errors.SEPAY_MONEY_SHORT": "{{message}}",
    },
    en: {
        "errors.SEPAY_INPUT_INVALID": "{{message}}",
        "errors.SEPAY_ACCOUNT_MISSING": "{{message}}",
        "errors.SEPAY_MONEY_SHORT": "{{message}}",
    },
}
