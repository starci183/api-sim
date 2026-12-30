import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up hotel is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.guestQuestion": "Cho mình hỏi khách sạn có chỗ đậu một xe hơi không?",
    "seed.roomType": "Phòng đôi",
    "seed.ratePlan": "Chỉ phòng",
    "example.message": "Mình đến muộn khoảng 23 giờ, khách sạn vẫn nhận phòng chứ?",
}

/** Display text of the Agoda codes and of the sample data. */
export const AGODA_MESSAGES: MessageBundle = {
    vi: {
        "errors.AGODA_INPUT_INVALID": "{{message}}",
        "errors.AGODA_BOOKING_MISSING": "{{message}}",
        "errors.AGODA_BOOKING_CANCELLED": "{{message}}",
        "errors.AGODA_PROFILE_MISSING": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.AGODA_INPUT_INVALID": "{{message}}",
        "errors.AGODA_BOOKING_MISSING": "{{message}}",
        "errors.AGODA_BOOKING_CANCELLED": "{{message}}",
        "errors.AGODA_PROFILE_MISSING": "{{message}}",
        ...SEED,
    },
}
