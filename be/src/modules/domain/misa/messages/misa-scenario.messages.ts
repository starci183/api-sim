/** The words of the stories at MISA AMIS: titles in both languages; the accountant's reason is Vietnamese. */
export const MISA_SCENARIO_WORDS = {
    sends: { vi: "App gửi đề nghị lập chứng từ", en: "The app asks for a voucher" },
    booked: {
        title: { vi: "Bán hàng được ghi sổ", en: "A sale is booked" },
        summary: {
            vi: "App gửi một chứng từ bán hàng, MISA gọi lại báo đã nhận, rồi kế toán lập chứng từ. App hỏi trạng thái sẽ thấy số chứng từ.",
            en: "The app sends a sales voucher, MISA calls back to say it took it, then the accountant books it. Asking for the status, the app sees the voucher number.",
        },
        callback: { vi: "MISA gọi lại: đã nhận đề nghị", en: "MISA calls back: the request is taken" },
        books: { vi: "Kế toán lập chứng từ", en: "The accountant books the voucher" },
    },
    refused: {
        title: { vi: "Chứng từ bị lỗi, kèm lý do", en: "A voucher is refused with its reason" },
        summary: {
            vi: "Đề nghị kế tiếp của app sẽ xử lý không thành công. MISA gọi lại kèm lý do; app phải báo cho người bán.",
            en: "The next request of the app fails. MISA calls back with the reason; the app has to tell the seller.",
        },
        breaks: { vi: "Đề nghị kế tiếp sẽ bị lỗi", en: "The next request will fail" },
        callback: { vi: "MISA gọi lại: không thành công", en: "MISA calls back: it failed" },
    },
    declined: {
        title: { vi: "Kế toán không lập được", en: "The accountant cannot book it" },
        summary: {
            vi: "MISA nhận đề nghị, nhưng kế toán báo thiếu tài khoản hạch toán. Không có callback thứ hai: app phải hỏi trạng thái mới biết.",
            en: "MISA takes the request, but the accountant reports a missing ledger account. No second callback comes: the app has to ask for the status.",
        },
        refuses: { vi: "Kế toán báo không lập được", en: "The accountant refuses it" },
        reason: "Thiếu tài khoản hạch toán",
    },
} as const
