import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED = {
    "seed.eventConsultation": "Tư vấn khách An",
    "seed.eventDelivery": "Giao hàng cho khách",
    "seed.eventLocation": "Tiệm Mẫu, 12 đường Thử Nghiệm",
    "seed.folder": "Tiệm Mẫu",
    "seed.noteName": "Ghi chú ca sáng.txt",
    "seed.noteText": "Mở cửa lúc 8 giờ. Nhớ gọi lại cho khách đặt lịch.",
    "seed.spreadsheet": "Lịch hẹn khách",
    "seed.tab": "Lịch hẹn",
    "seed.headDate": "Ngày",
    "seed.headCustomer": "Khách",
    "seed.headService": "Dịch vụ",
    "seed.rowCustomer": "Trần Văn Bình",
    "seed.rowService": "Tư vấn tại tiệm",
    "example.summary": "Tư vấn khách hàng",
    "example.cell": "Khách mới",
    "example.fileName": "Ghi chú.txt",
    "example.fileText": "Nội dung ghi chú",
} as const

/** Display text of the Google codes and of the sample data. */
export const GOOGLE_MESSAGES: MessageBundle = {
    vi: { "errors.GOOGLE_INPUT_INVALID": "{{message}}", ...SEED },
    en: { "errors.GOOGLE_INPUT_INVALID": "{{message}}", ...SEED },
}
