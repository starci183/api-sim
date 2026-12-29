import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.hello": "Chào bạn, Tiệm Mẫu giúp gì được cho bạn?",
    "seed.menu": "Xem thực đơn",
    "seed.hours": "Giờ mở cửa",
    "seed.groupName": "Nhóm Tiệm Mẫu",
    "seed.groupHello": "Cuối tuần này tiệm mở cửa mấy giờ nhỉ?",
    "example.message": "Cho mình đặt một bàn tối nay",
    "example.sample": "Dạ còn ạ.",
    "seed.linkedFile": "Tệp mẫu. api-sim không tải tệp mà app gửi bằng địa chỉ.",
}

/** Display text of the Telegram codes and of the sample data. */
export const TELEGRAM_MESSAGES: MessageBundle = {
    vi: { "errors.TELEGRAM_INPUT_INVALID": "{{message}}", "errors.TELEGRAM_CALL_REFUSED": "{{message}}", ...SEED },
    en: { "errors.TELEGRAM_INPUT_INVALID": "{{message}}", "errors.TELEGRAM_CALL_REFUSED": "{{message}}", ...SEED },
}
