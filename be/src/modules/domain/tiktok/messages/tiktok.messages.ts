import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts the screens show: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.bio": "Tiệm Mẫu, đồ thủ công",
    "seed.videoDraft": "Bản nháp chỉ mình xem",
    "seed.videoPacking": "Gói hàng cuối tuần",
    "seed.videoCamera": "Thử máy ảnh mới",
    "seed.videoNew": "Mẫu mới về",
}

/** Display text of the TikTok codes: each error carries its own plain sentence in `message`. */
export const TIKTOK_MESSAGES: MessageBundle = {
    vi: {
        "errors.TIKTOK_FAIL_REASON_UNKNOWN": "{{message}}",
        "errors.TIKTOK_INPUT_INVALID": "{{message}}",
        "errors.TIKTOK_PAGE_CLOSED": "{{message}}",
        "errors.TIKTOK_PROFILE_NOT_CHOSEN": "{{message}}",
        "errors.TIKTOK_SCOPES_REFUSED": "{{message}}",
        "errors.TIKTOK_PUBLISH_MISSING": "{{message}}",
        "errors.TIKTOK_UPLOAD_UNFINISHED": "{{message}}",
        "errors.TIKTOK_NOT_CONNECTED": "{{message}}",
        "errors.TIKTOK_APP_CONNECTED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.TIKTOK_INPUT_INVALID": "{{message}}",
        "errors.TIKTOK_PAGE_CLOSED": "{{message}}",
        "errors.TIKTOK_PROFILE_NOT_CHOSEN": "{{message}}",
        "errors.TIKTOK_SCOPES_REFUSED": "{{message}}",
        "errors.TIKTOK_PUBLISH_MISSING": "{{message}}",
        "errors.TIKTOK_UPLOAD_UNFINISHED": "{{message}}",
        "errors.TIKTOK_NOT_CONNECTED": "{{message}}",
        "errors.TIKTOK_APP_CONNECTED": "{{message}}",
        ...SEED,
    },
}
