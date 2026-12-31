import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.oaName": "Tiệm Mẫu",
    "seed.customerHello": "Cho mình hỏi lịch hẹn ngày mai còn chỗ không?",
    "example.message": "Shop còn hàng không?",
    "example.sample": "Dạ, bên em nhận được tin rồi ạ.",
    "example.name": "Nguyễn Thị An",
    "example.address": "12 Đường Số 3",
    "example.ward": "Phường Tân Thuận",
    "example.city": "Thành phố Hồ Chí Minh",
    "seed.customerFile": "ghi-chu-khach.txt",
    "seed.customerFileText": "Ghi chú của khách, dữ liệu mẫu.",
    "seed.templateReminder": "Lịch hẹn khách",
    "seed.templateReminderBody": "Chào <customer_name>, bạn có lịch hẹn tại Tiệm Mẫu ngày <date>, mã <code>.",
    "seed.templateReceipt": "Xác nhận thanh toán",
    "seed.templateReceiptBody": "Tiệm Mẫu đã nhận <amount> đồng của <customer_name>.",
    "seed.templatePromotion": "Ưu đãi cuối tuần",
    "seed.templatePromotionBody": "<customer_name> ơi, Tiệm Mẫu có ưu đãi cuối tuần này.",
}

/** Display text of the Zalo codes and of the sample data. */
export const ZALO_MESSAGES: MessageBundle = {
    vi: {
        "errors.ZALO_STICKER_UNKNOWN": "{{message}}",
        "errors.ZALO_INPUT_INVALID": "{{message}}",
        "errors.ZALO_PAGE_CLOSED": "{{message}}",
        "errors.ZALO_TEMPLATE_MISSING": "{{message}}",
        "errors.ZALO_PROFILE_MISSING": "{{message}}",
        "errors.ZALO_PICTURE_REFUSED": "{{message}}",
        "errors.ZALO_TEXT_MISSING": "{{message}}",
        "errors.ZALO_BUTTON_MISSING": "{{message}}",
        "errors.ZALO_BUTTON_SILENT": "{{message}}",
        "errors.ZALO_CARD_MISSING": "{{message}}",
        "errors.ZALO_CARD_ANSWERED": "{{message}}",
        "errors.ZALO_APP_CONNECTED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.ZALO_INPUT_INVALID": "{{message}}",
        "errors.ZALO_PAGE_CLOSED": "{{message}}",
        "errors.ZALO_TEMPLATE_MISSING": "{{message}}",
        "errors.ZALO_PROFILE_MISSING": "{{message}}",
        "errors.ZALO_PICTURE_REFUSED": "{{message}}",
        "errors.ZALO_TEXT_MISSING": "{{message}}",
        "errors.ZALO_BUTTON_MISSING": "{{message}}",
        "errors.ZALO_BUTTON_SILENT": "{{message}}",
        "errors.ZALO_CARD_MISSING": "{{message}}",
        "errors.ZALO_CARD_ANSWERED": "{{message}}",
        "errors.ZALO_APP_CONNECTED": "{{message}}",
        ...SEED,
    },
}

/** The genders as Zalo writes them on the wire, whatever the language. */
export const ZALO_GENDERS = { male: "Nam", female: "Nữ" } as const
