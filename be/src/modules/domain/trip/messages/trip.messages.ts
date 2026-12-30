import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up hotel is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.roomDeluxe": "Phòng Deluxe giường đôi",
    "seed.hotelName": "Khách sạn Hoa Sứ",
    "seed.roomTwin": "Phòng hai giường đơn",
    "seed.guestRemark": "Cho mình phòng tầng cao nhé.",
    "seed.cancelReason": "Đổi kế hoạch chuyến đi",
    "seed.closeTip": "Cuộc trò chuyện đã đóng.",
    "example.message": "Mình đến khoảng 11 giờ sáng, nhận phòng sớm được không?",
}

/** Display text of the Trip.com codes and of the sample data. */
export const TRIP_MESSAGES: MessageBundle = {
    vi: {
        "errors.TRIP_INPUT_INVALID": "{{message}}",
        "errors.TRIP_PROFILE_MISSING": "{{message}}",
        "errors.TRIP_BOOKING_MISSING": "{{message}}",
        "errors.TRIP_BOOKING_CANCELLED": "{{message}}",
        "errors.TRIP_BOOKING_ANSWERED": "{{message}}",
        "errors.TRIP_CHAT_CLOSED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.TRIP_INPUT_INVALID": "{{message}}",
        "errors.TRIP_PROFILE_MISSING": "{{message}}",
        "errors.TRIP_BOOKING_MISSING": "{{message}}",
        "errors.TRIP_BOOKING_CANCELLED": "{{message}}",
        "errors.TRIP_BOOKING_ANSWERED": "{{message}}",
        "errors.TRIP_CHAT_CLOSED": "{{message}}",
        ...SEED,
    },
}
