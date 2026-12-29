import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the Graph refusals; the wire sentence itself is English, as Meta's is. */
export const META_MESSAGES: MessageBundle = {
    vi: {
        "errors.META_TOKEN_EXPIRED": "Token đã hết hạn.",
        "errors.META_TOKEN_INVALID": "Token không đúng.",
        "errors.META_MISSING_OBJECT": "Không có đối tượng này. {{detail}}",
        "errors.META_PARAMETER": "Tham số không đúng. {{detail}}",
        "errors.META_OUTSIDE_WINDOW": "Đã quá khung 24 giờ.",
        "errors.META_BLOCKED": "Khách đã chặn Trang.",
        "errors.META_PERMISSION": "Thiếu quyền. {{detail}}",
        "errors.META_APP_RATE": "Ứng dụng gọi quá nhiều.",
        "errors.META_PAGE_RATE": "Trang gọi quá nhiều.",
        "errors.META_CALL_RATE": "Gửi tin quá nhiều.",
        "errors.META_ALREADY_REPLIED": "Bình luận này đã được trả lời riêng.",
        "errors.META_MEDIA_NOT_READY": "Nội dung chưa xử lý xong.",
        "errors.META_ACTION_INPUT": "{{detail}}",
    },
    en: {
        "errors.META_TOKEN_EXPIRED": "The token has expired.",
        "errors.META_TOKEN_INVALID": "The token is not valid.",
        "errors.META_MISSING_OBJECT": "There is no such object. {{detail}}",
        "errors.META_PARAMETER": "A parameter is wrong. {{detail}}",
        "errors.META_OUTSIDE_WINDOW": "The 24-hour window has passed.",
        "errors.META_BLOCKED": "The customer blocked the Page.",
        "errors.META_PERMISSION": "A permission is missing. {{detail}}",
        "errors.META_APP_RATE": "The app made too many calls.",
        "errors.META_PAGE_RATE": "The Page made too many calls.",
        "errors.META_CALL_RATE": "Too many messages were sent.",
        "errors.META_ALREADY_REPLIED": "This comment already has a private reply.",
        "errors.META_MEDIA_NOT_READY": "The media is not processed yet.",
        "errors.META_ACTION_INPUT": "{{detail}}",
    },
}

/** Vietnamese words of the simulated products: names a screen or an app reads. */
export const META_COPY = {
    title: "Facebook và Instagram",
    appName: "Ứng dụng thử",
    someone: "Người dùng",
    exampleSample: "Dạ còn ạ.",
    exampleMessage: "Shop còn hàng không?",
    exampleComment: "Giá bao nhiêu vậy shop?",
    exampleCommentEdit: "Giá bao nhiêu vậy shop ơi?",
    exampleReply: "Dạ bạn nhắn tin cho tiệm nhé.",
    examplePost: "Hàng mới về",
} as const

/** The Vietnamese of the sample data: the invented shop and what was said to it. */
export const META_SEED_COPY = {
    pageName: "Tiệm Mẫu",
    pageCategory: "Cửa hàng",
    askSize: "Shop ơi, mẫu này còn không ạ?",
    answerSize: "Dạ còn ạ, giá 150.000đ.",
    askShipping: "Cho mình hỏi phí ship.",
    askColor: "Mẫu này còn màu xanh không?",
    newStock: "Hàng mới về, mời bạn ghé xem.",
    askPrice: "Giá bao nhiêu vậy shop?",
    praise: "Đẹp quá!",
    hours: "Cuối tuần tiệm mở cửa từ 8 giờ.",
    corner: "Góc nhỏ của Tiệm Mẫu",
    cute: "Xinh quá tiệm ơi",
    leadForm: "Nhận báo giá",
} as const
