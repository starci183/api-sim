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
    "seed.shop": "Tiệm Mẫu",
    "seed.shopStreet": "12 đường Thử Nghiệm",
    "seed.shopCity": "Thành phố Mẫu",
    "seed.reviewLamp": "Đèn giấy xinh, gói cẩn thận. Bạn tư vấn nói chuyện dễ thương lắm.",
    "seed.reviewLampReply": "Tiệm cảm ơn bạn nhiều. Khi nào thay giấy đèn thì ghé, tiệm thay giúp nhé.",
    "seed.reviewLate": "Hẹn giao thứ bảy mà chủ nhật mới có hàng, gọi tiệm hai lần không ai nghe máy.",
    "seed.reviewLateReply": "Tiệm xin lỗi vì giao trễ. Tiệm đã gọi lại cho bạn và hoàn phí giao rồi ạ.",
    "seed.reviewParking": "Đồ đẹp nhưng chỗ để xe hơi chật.",
    "seed.reviewCrack": "Chiếc ly mình mua bị nứt ở quai, nhắn tiệm chưa thấy trả lời.",
    "seed.customerKhanh": "Hoàng Gia Khánh",
    "seed.customerLan": "Đỗ Mai Lan",
    "example.sample": "Tiệm cảm ơn bạn nhiều!",
    "example.review": "Nhân viên quên món mình đặt, phải chờ thêm nửa tiếng.",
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
