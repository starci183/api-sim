import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up guests are Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.roomRiver": "Phòng đôi hướng sông",
    "seed.roomGarden": "Phòng gia đình hướng vườn",
    "seed.mealPlan": "Bao gồm bữa sáng.",
    "seed.guestAsk": "Chúng mình đến muộn, nhận phòng lúc 1 giờ sáng được không?",
    "seed.reviewHeadline": "Yên tĩnh, gần bờ sông",
    "seed.reviewPositive": "Nhân viên trực đêm nhiệt tình.",
    "seed.reviewNegative": "Vòi sen hơi yếu.",
    "seed.flagged": "Tin nhắn mẫu bị đánh dấu lừa đảo.",
    "example.message": "Khách sạn có chỗ đậu xe không?",
    "example.answer": "Dạ được ạ, lễ tân trực suốt đêm.",
    "example.review": "Phòng sạch, vị trí thuận tiện.",
}

/** Display text of the Booking.com codes and of the sample data. */
export const BOOKING_MESSAGES: MessageBundle = {
    vi: { "errors.BOOKING_INPUT_INVALID": "{{message}}", ...SEED },
    en: { "errors.BOOKING_INPUT_INVALID": "{{message}}", ...SEED },
}
