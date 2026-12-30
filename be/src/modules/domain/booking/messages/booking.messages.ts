import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up guests are Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.roomRiver": "Phòng đôi hướng sông",
    "seed.roomGarden": "Phòng gia đình hướng vườn",
    "seed.guestAsk": "Chúng mình đến muộn, nhận phòng lúc 1 giờ sáng được không?",
    "seed.reviewHeadline": "Yên tĩnh, gần bờ sông",
    "seed.reviewPositive": "Nhân viên trực đêm nhiệt tình.",
    "seed.reviewNegative": "Vòi sen hơi yếu.",
    "example.message": "Khách sạn có chỗ đậu xe không?",
    "example.answer": "Dạ được ạ, lễ tân trực suốt đêm.",
}

/** Display text of the Booking.com codes and of the sample data. */
export const BOOKING_MESSAGES: MessageBundle = {
    vi: {
        "errors.BOOKING_INPUT_INVALID": "{{message}}",
        "errors.BOOKING_RESERVATION_MISSING": "{{message}}",
        "errors.BOOKING_CONVERSATION_MISSING": "{{message}}",
        "errors.BOOKING_PROFILE_MISSING": "{{message}}",
        "errors.BOOKING_RESERVATION_CANCELLED": "{{message}}",
        "errors.BOOKING_MESSAGE_MISSING": "{{message}}",
        "errors.BOOKING_STAY_REVIEWED": "{{message}}",
        "errors.BOOKING_REPLY_MISSING": "{{message}}",
        "errors.BOOKING_CONVERSATION_CLOSED": "{{message}}",
        "errors.BOOKING_REVIEW_MISSING": "{{message}}",
        "errors.BOOKING_REVIEW_WORDLESS": "{{message}}",
        "errors.BOOKING_REVIEW_REPLIED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.BOOKING_INPUT_INVALID": "{{message}}",
        "errors.BOOKING_RESERVATION_MISSING": "{{message}}",
        "errors.BOOKING_CONVERSATION_MISSING": "{{message}}",
        "errors.BOOKING_PROFILE_MISSING": "{{message}}",
        "errors.BOOKING_RESERVATION_CANCELLED": "{{message}}",
        "errors.BOOKING_MESSAGE_MISSING": "{{message}}",
        "errors.BOOKING_STAY_REVIEWED": "{{message}}",
        "errors.BOOKING_REPLY_MISSING": "{{message}}",
        "errors.BOOKING_CONVERSATION_CLOSED": "{{message}}",
        "errors.BOOKING_REVIEW_MISSING": "{{message}}",
        "errors.BOOKING_REVIEW_WORDLESS": "{{message}}",
        "errors.BOOKING_REVIEW_REPLIED": "{{message}}",
        ...SEED,
    },
}
