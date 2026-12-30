/** The words of the stories at TikTok: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const TIKTOK_SCENARIO_WORDS = {
    sends: {
        vi: "Bạn đăng một video từ app, chờ tối đa 2 phút",
        en: "Publish a video from your app, within 2 minutes",
    },
    caption: "Áo thun trắng về lại đủ size, ghé tiệm thử nhé!",
    published: {
        title: { vi: "Đăng video, TikTok xử lý xong", en: "Publishes a video and TikTok finishes it" },
        summary: {
            vi: "App gửi một video lên, TikTok xử lý rồi báo đã đăng. Video hiện trên trang của tài khoản.",
            en: "The app sends a video, TikTok processes it and reports that it is published. It then stands on the account's page.",
        },
        finishes: { vi: "TikTok xử lý xong video", en: "TikTok finishes the video" },
        learns: { vi: "App biết video đã đăng", en: "The app learns that the video is published" },
    },
    rejected: {
        title: { vi: "Đăng video nhưng bị TikTok từ chối", en: "Publishes a video and TikTok refuses it" },
        summary: {
            vi: "TikTok báo video sai định dạng. App phải cho người đăng biết lý do thay vì để trạng thái đang xử lý mãi.",
            en: "TikTok reports a wrong file format. The app has to tell the author why instead of showing it as processing for ever.",
        },
        fails: { vi: "TikTok từ chối: sai định dạng tệp", en: "TikTok refuses it: wrong file format" },
        learns: { vi: "App biết video bị từ chối", en: "The app learns that the video was refused" },
    },
    revoked: {
        title: { vi: "Chủ tài khoản gỡ app", en: "The account owner removes the app" },
        summary: {
            vi: "Chủ tài khoản gỡ quyền của app ngay trong TikTok. App phải ngừng đăng và mời kết nối lại. Cần một tài khoản đã kết nối.",
            en: "The owner removes the app's permission inside TikTok. The app has to stop publishing and ask to connect again. Needs an account that is connected.",
        },
        removes: { vi: "Chủ tài khoản gỡ app", en: "The owner removes the app" },
        learns: { vi: "App biết mình đã bị gỡ", en: "The app learns that it was removed" },
    },
} as const
