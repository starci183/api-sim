import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.hello": "Chào bạn, Tiệm Mẫu giúp gì được cho bạn?",
    "seed.menu": "Xem thực đơn",
    "seed.hours": "Giờ mở cửa",
    "seed.groupName": "Nhóm Tiệm Mẫu",
    "seed.groupHello": "Cuối tuần này tiệm mở cửa mấy giờ nhỉ?",
    "example.message": "Cho mình đặt một bàn tối nay",
    "example.sample": "Dạ, bên em nhận được tin rồi ạ.",
    "seed.linkedFile": "Tệp mẫu. api-sim không tải tệp mà app gửi bằng địa chỉ.",
}

/** Display text of the Telegram codes and of the sample data. */
export const TELEGRAM_MESSAGES: MessageBundle = {
    vi: {
        "errors.TELEGRAM_INPUT_INVALID": "{{message}}",
        "errors.TELEGRAM_PROFILE_MISSING": "{{message}}",
        "errors.TELEGRAM_BUTTON_MISSING": "{{message}}",
        "errors.TELEGRAM_BUTTON_SILENT": "{{message}}",
        "errors.TELEGRAM_BOT_AWAY": "{{message}}",
        "errors.TELEGRAM_GROUP_MISSING": "{{message}}",
        "errors.TELEGRAM_NOT_STARTED": "{{message}}",
        "errors.TELEGRAM_BOT_MISSING": "{{message}}",
        "errors.TELEGRAM_APP_CONNECTED": "{{message}}",
        "errors.TELEGRAM_CHAT_MISSING": "{{message}}",
        "errors.TELEGRAM_CHAT_OF_ANOTHER": "{{message}}",
        "errors.TELEGRAM_BOT_BLOCKED": "{{message}}",
        "errors.TELEGRAM_PICTURE_REFUSED": "{{message}}",
        "errors.TELEGRAM_TEXT_MISSING": "{{message}}",
        "errors.TELEGRAM_TEXT_TOO_LONG": "{{message}}",
        "errors.TELEGRAM_REPLY_ELSEWHERE": "{{message}}",
        "errors.TELEGRAM_CALL_REFUSED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.TELEGRAM_INPUT_INVALID": "{{message}}",
        "errors.TELEGRAM_PROFILE_MISSING": "{{message}}",
        "errors.TELEGRAM_BUTTON_MISSING": "{{message}}",
        "errors.TELEGRAM_BUTTON_SILENT": "{{message}}",
        "errors.TELEGRAM_BOT_AWAY": "{{message}}",
        "errors.TELEGRAM_GROUP_MISSING": "{{message}}",
        "errors.TELEGRAM_NOT_STARTED": "{{message}}",
        "errors.TELEGRAM_BOT_MISSING": "{{message}}",
        "errors.TELEGRAM_APP_CONNECTED": "{{message}}",
        "errors.TELEGRAM_CHAT_MISSING": "{{message}}",
        "errors.TELEGRAM_CHAT_OF_ANOTHER": "{{message}}",
        "errors.TELEGRAM_BOT_BLOCKED": "{{message}}",
        "errors.TELEGRAM_PICTURE_REFUSED": "{{message}}",
        "errors.TELEGRAM_TEXT_MISSING": "{{message}}",
        "errors.TELEGRAM_TEXT_TOO_LONG": "{{message}}",
        "errors.TELEGRAM_REPLY_ELSEWHERE": "{{message}}",
        "errors.TELEGRAM_CALL_REFUSED": "{{message}}",
        ...SEED,
    },
}
