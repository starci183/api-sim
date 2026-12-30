/** The words of the stories at SePay: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const SEPAY_SCENARIO_WORDS = {
    takes: { vi: "App nhận báo tiền vào", en: "The app is told of the money" },
    paid: {
        title: { vi: "Khách quét mã, chuyển đủ", en: "Scans the code and pays in full" },
        summary: {
            vi: "Khách quét mã đơn DH1042 và chuyển đúng 350.000đ. App phải khớp được đơn.",
            en: "A customer scans the code of order DH1042 and transfers exactly 350,000 VND. The app has to match the order.",
        },
        pays: { vi: "Khách chuyển 350.000đ, ghi DH1042", en: "The customer transfers 350,000 VND for DH1042" },
    },
    short: {
        title: { vi: "Khách chuyển thiếu rồi bù", en: "Pays too little, then the rest" },
        summary: {
            vi: "Đơn DH1043 giá 350.000đ mà khách chuyển 300.000đ, sau đó chuyển thêm 50.000đ. App phải cộng hai lần tiền.",
            en: "Order DH1043 costs 350,000 VND; the customer transfers 300,000 and later 50,000 more. The app has to add up both.",
        },
        paysLess: { vi: "Khách chuyển thiếu, chỉ 300.000đ", en: "The customer transfers only 300,000 VND" },
        paysRest: { vi: "Khách chuyển thêm 50.000đ", en: "The customer transfers 50,000 VND more" },
    },
    twice: {
        title: { vi: "Khách chuyển nhầm hai lần", en: "Pays twice by mistake" },
        summary: {
            vi: "Hai giao dịch cùng số tiền, cùng nội dung DH1044 nhưng khác mã giao dịch. App phải thấy khách trả dư, không được bỏ qua lần hai.",
            en: "Two transfers of the same amount for DH1044, each with an id of its own. The app has to see an overpayment and not drop the second one.",
        },
        pays: { vi: "Khách chuyển 350.000đ", en: "The customer transfers 350,000 VND" },
        paysAgain: { vi: "Khách tưởng chưa được, chuyển lại", en: "The customer thinks it failed and pays again" },
    },
    noCode: {
        title: { vi: "Khách ghi sai nội dung", en: "Leaves out the order code" },
        summary: {
            vi: "Khách chuyển đủ tiền nhưng quên ghi mã đơn, nên SePay báo về không có mã thanh toán. App phải để nhân viên khớp tay.",
            en: "The customer pays in full but forgets the order code, so SePay reports no payment code. The app has to leave the match to a person.",
        },
        pays: { vi: "Khách chuyển 350.000đ, quên mã đơn", en: "The customer transfers 350,000 VND without the code" },
    },
    reread: {
        title: { vi: "App lỡ báo, đọc lại bằng API v2", en: "The app missed the notice and reads it from API v2" },
        summary: {
            vi: "Tiền vào lúc app đang lỗi. App chạy lại rồi gọi danh sách giao dịch của API v2, ở đó giao dịch ghi webhook chưa thành công.",
            en: "The money comes in while the app is failing. Back again, the app reads the transaction list of API v2, where the transfer says its webhook did not succeed.",
        },
        pays: { vi: "Khách chuyển 350.000đ, ghi DH1046", en: "The customer transfers 350,000 VND for DH1046" },
        reads: { vi: "App đọc lại giao dịch qua API v2", en: "The app reads the transfer from API v2" },
    },
    resent: {
        title: { vi: "App lỗi, SePay gửi lại", en: "The app fails and SePay sends again" },
        summary: {
            vi: "Bạn cho app trả lỗi 500 lúc tiền vào, rồi cho chạy lại. Trong lúc diễn, tuỳ chọn gửi lại khi app lỗi được bật và chạy nhanh gấp 60 lần, xong trả về như cũ.",
            en: "You let the app answer 500 when the money comes in, then let it work again. While the story plays, sending again on an error is on and sixty times faster; afterwards your setting is back.",
        },
        break: { vi: "Bạn cho app trả lỗi 500, hoặc tắt app", en: "Let your app answer 500, or stop it" },
        pays: { vi: "Khách chuyển 350.000đ, ghi DH1045", en: "The customer transfers 350,000 VND for DH1045" },
        fails: { vi: "App không nhận được báo tiền vào", en: "The app does not take the notice" },
        mend: { vi: "Bạn cho app chạy lại bình thường", en: "Let your app work again" },
        arrives: { vi: "SePay gửi lại, app nhận được", en: "SePay sends again and the app takes it" },
    },
} as const
