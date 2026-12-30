/** The words of the stories at Trip.com: titles in both languages; what the guest writes is Vietnamese. */
export const TRIP_SCENARIO_WORDS = {
    books: { vi: "Khách đặt phòng", en: "The guest books a room" },
    takes: { vi: "App nhận đơn", en: "The app takes the booking" },
    stay: {
        title: { vi: "Khách đặt phòng rồi hỏi nhận sớm", en: "Books, then asks to check in early" },
        summary: {
            vi: "Khách đặt Deluxe hai đêm rồi nhắn hỏi nhận phòng sớm. App phải xác nhận đơn và trả lời được tin nhắn.",
            en: "A guest books a Deluxe room for two nights, then asks for an early check-in. The app has to confirm the booking and answer the message.",
        },
        asks: { vi: "Khách hỏi nhận phòng sớm", en: "The guest asks to check in early" },
        question: "Mình đến khoảng 11 giờ sáng, nhận phòng sớm được không ạ?",
        hears: { vi: "App nhận tin nhắn", en: "The app gets the message" },
        replies: { vi: "App trả lời khách", en: "The app answers the guest" },
    },
    change: {
        title: { vi: "Khách ở thêm một đêm", en: "Stays one night longer" },
        summary: {
            vi: "Đặt hai đêm rồi đổi thành ba đêm, giá tính lại. App phải sửa đúng đơn cũ, không tạo đơn mới.",
            en: "Two nights become three and the price is worked out again. The app has to change the same booking, not make a new one.",
        },
        changes: { vi: "Khách đổi thành ba đêm", en: "The guest changes to three nights" },
        takes: { vi: "App sửa đơn", en: "The app changes the booking" },
    },
    cancel: {
        title: { vi: "Khách huỷ phòng", en: "Cancels the booking" },
        summary: {
            vi: "Khách đặt phòng rồi huỷ. App phải huỷ đúng đơn và mở bán lại phòng.",
            en: "A guest books, then cancels. The app has to cancel that booking and put the room back on sale.",
        },
        cancels: { vi: "Khách huỷ phòng", en: "The guest cancels" },
        takes: { vi: "App huỷ đơn", en: "The app cancels the booking" },
    },
    resend: {
        title: { vi: "Trip.com gửi lại đơn", en: "Trip.com sends the booking again" },
        summary: {
            vi: "Cùng một đơn được gửi hai lần, như khi Trip.com không thấy phản hồi. App không được giữ hai phòng.",
            en: "The same booking arrives twice, as when Trip.com saw no answer. The app must not hold two rooms.",
        },
        resends: { vi: "Trip.com gửi lại đúng đơn đó", en: "Trip.com sends that booking again" },
        takes: { vi: "App nhận lại, không tạo đơn trùng", en: "The app takes it without a second booking" },
    },
} as const
