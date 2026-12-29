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
    vi: { "errors.TIKTOK_INPUT_INVALID": "{{message}}", ...SEED },
    en: { "errors.TIKTOK_INPUT_INVALID": "{{message}}", ...SEED },
}
