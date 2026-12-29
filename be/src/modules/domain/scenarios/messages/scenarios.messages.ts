import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the scenarios codes, Vietnamese and English. */
export const SCENARIOS_MESSAGES: MessageBundle = {
    vi: {
        "errors.SCENARIOS_NOT_FOUND": "Không có tình huống, lượt chạy hoặc người này: {{id}}.",
        "errors.SCENARIOS_BUSY": "Cửa hàng này đang chạy một tình huống khác. Dừng nó rồi thử lại.",
    },
    en: {
        "errors.SCENARIOS_NOT_FOUND": "There is no such story, run or person: {{id}}.",
        "errors.SCENARIOS_BUSY": "This shop is playing another story. Stop that one first.",
    },
}
