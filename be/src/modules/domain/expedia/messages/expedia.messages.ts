import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up hotel is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.guestQuestion": "Cho mình hỏi khách sạn có cho gửi hành lý sớm không?",
    "seed.reviewTitle": "Phòng sạch, nhân viên nhiệt tình",
    "seed.reviewBody": "Mình ở hai đêm, phòng yên tĩnh và gần trung tâm. Bữa sáng hơi ít món.",
    "seed.specialRequest": "Xin phòng tầng cao nếu còn.",
    "example.message": "Mình đến muộn khoảng 23 giờ, khách sạn vẫn nhận phòng chứ?",
    "example.review": "Chỗ ở thoải mái, lần sau mình sẽ quay lại.",
    "example.reviewTitle": "Sẽ quay lại",
    "example.response": "Cảm ơn bạn đã ghé, hẹn gặp lại.",
}

/** Display text of the Expedia codes and of the sample data. */
export const EXPEDIA_MESSAGES: MessageBundle = {
    vi: {
        "errors.EXPEDIA_INPUT_INVALID": "{{message}}",
        "errors.EXPEDIA_MISSING": "{{message}}",
        "errors.EXPEDIA_NOT_ALLOWED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.EXPEDIA_INPUT_INVALID": "{{message}}",
        "errors.EXPEDIA_MISSING": "{{message}}",
        "errors.EXPEDIA_NOT_ALLOWED": "{{message}}",
        ...SEED,
    },
}
