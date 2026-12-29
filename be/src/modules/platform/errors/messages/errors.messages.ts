import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the errors capability codes, Vietnamese and English. */
export const ERRORS_MESSAGES: MessageBundle = {
    vi: {
        "errors.ERRORS_INTERNAL": "\u0110\u00e3 x\u1ea3y ra l\u1ed7i kh\u00f4ng mong mu\u1ed1n.",
        "errors.ERRORS_BODY_TOO_LARGE":
            "N\u1ed9i dung g\u1eedi l\u00ean l\u1edbn h\u01a1n {{limit}} byte cho ph\u00e9p.",
        "errors.ERRORS_DOOR_MISSING": "Kh\u00f4ng c\u00f3 \u0111\u1ecba ch\u1ec9 n\u00e0y.",
        "errors.ERRORS_REQUEST_UNREADABLE":
            "Kh\u00f4ng \u0111\u1ecdc \u0111\u01b0\u1ee3c y\u00eau c\u1ea7u: n\u1ed9i dung, \u0111\u1ecba ch\u1ec9 ho\u1eb7c ki\u1ec3u d\u1eef li\u1ec7u sai d\u1ea1ng.",
    },
    en: {
        "errors.ERRORS_INTERNAL": "An unexpected error occurred.",
        "errors.ERRORS_BODY_TOO_LARGE": "The request body is larger than the allowed {{limit}} bytes.",
        "errors.ERRORS_DOOR_MISSING": "There is nothing at this address.",
        "errors.ERRORS_REQUEST_UNREADABLE":
            "The request cannot be read: its body, address or content type is malformed.",
    },
}
