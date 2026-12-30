import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up hotel is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.hotelName": "Khách sạn Bến Trúc",
    "seed.roomTwin": "Phòng hai giường nhìn ra vườn",
    "seed.roomDouble": "Phòng giường đôi nhìn ra phố",
    "seed.planBreakfast": "Có ăn sáng",
    "seed.planRoomOnly": "Chỉ phòng",
    "seed.guestRequest": "Cho mình xin phòng yên tĩnh.",
}

/** Display text of the Traveloka codes and of the sample data. */
export const TRAVELOKA_MESSAGES: MessageBundle = {
    vi: {
        "errors.TRAVELOKA_INPUT_INVALID": "{{message}}",
        "errors.TRAVELOKA_PROFILE_MISSING": "{{message}}",
        "errors.TRAVELOKA_BOOKING_MISSING": "{{message}}",
        "errors.TRAVELOKA_BOOKING_CANCELLED": "{{message}}",
        "errors.TRAVELOKA_STAY_UNAVAILABLE": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.TRAVELOKA_INPUT_INVALID": "{{message}}",
        "errors.TRAVELOKA_PROFILE_MISSING": "{{message}}",
        "errors.TRAVELOKA_BOOKING_MISSING": "{{message}}",
        "errors.TRAVELOKA_BOOKING_CANCELLED": "{{message}}",
        "errors.TRAVELOKA_STAY_UNAVAILABLE": "{{message}}",
        ...SEED,
    },
}
