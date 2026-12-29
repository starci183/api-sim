/** The words of the stories at Dynamics 365: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const DYNAMICS_SCENARIO_WORDS = {
    takes: { vi: "App nhận webhook của Dynamics", en: "The app receives the Dynamics webhook" },
    asks: { vi: "Khách điền form hỏi giá", en: "A customer asks for a price on the web form" },
    qualifies: { vi: "Nhân viên chuyển khách thành cơ hội bán hàng", en: "The seller qualifies the lead" },
    won: {
        title: { vi: "Khách tiềm năng mới, chốt được đơn", en: "A new lead becomes a won deal" },
        summary: {
            vi: "Khách điền form, app ghi nhận đã liên hệ, nhân viên gửi báo giá rồi chốt đơn. Xem app nhận đủ các thay đổi không.",
            en: "A customer fills in the form, the app marks the contact made, the seller sends an offer and wins. See whether the app gets every change.",
        },
        subject: "Báo giá 200 bộ quà tặng cuối năm",
        company: "Xưởng Gỗ Đồi Thông",
        marks: { vi: "App ghi khách là đã liên hệ", en: "The app marks the lead as contacted" },
        proposes: { vi: "Nhân viên gửi báo giá", en: "The seller sends the offer" },
        wins: { vi: "Nhân viên chốt được đơn", en: "The seller wins the deal" },
    },
    lost: {
        title: { vi: "Mất khách vào tay đối thủ", en: "A deal lost to a competitor" },
        summary: {
            vi: "Khách hỏi giá, nhân viên liên hệ rồi mở cơ hội, nhưng khách mua nơi khác. Xem app có ngừng chăm khách này không.",
            en: "A customer asks for a price, the seller calls and opens an opportunity, but the customer buys elsewhere. See whether the app stops following up.",
        },
        subject: "Hỏi giá kệ trưng bày cho cửa hàng",
        company: "Tiệm Trà Lá Sen",
        calls: { vi: "Nhân viên đã gọi cho khách", en: "The seller has called the customer" },
        loses: { vi: "Khách mua nơi khác", en: "The customer buys elsewhere" },
    },
    contact: {
        title: { vi: "Đổi số điện thoại, app đồng bộ lại", en: "A new phone number, synced by the app" },
        summary: {
            vi: "Nhân viên sửa số điện thoại của một người liên hệ, app cập nhật lại người đó rồi đọc phần dữ liệu vừa đổi.",
            en: "The seller changes a contact's phone number, the app updates that contact and then reads what has changed.",
        },
        phone: "0900000123",
        renumbers: { vi: "Nhân viên sửa số điện thoại", en: "The seller changes the phone number" },
        updates: { vi: "App cập nhật người liên hệ", en: "The app updates the contact" },
        reads: { vi: "App đọc thay đổi qua change tracking", en: "The app reads the change through change tracking" },
    },
} as const
