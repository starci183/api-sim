/** The words of the stories at Traveloka: titles in both languages. */
export const TRAVELOKA_SCENARIO_WORDS = {
    books: { vi: "Khách đặt phòng", en: "The guest books a room" },
    takes: { vi: "App nhận đơn", en: "The app takes the booking" },
    stay: {
        title: { vi: "Khách xem phòng rồi đặt", en: "Looks at the room, then books" },
        summary: {
            vi: "Traveloka hỏi khách sạn còn phòng không, sau đó khách đặt hai đêm. App phải trả lời được cả hai lần.",
            en: "Traveloka asks the hotel whether the room is free, then the guest books two nights. The app has to answer both.",
        },
        looks: { vi: "Khách xem phòng", en: "The guest looks at the room" },
        answers: { vi: "App trả lời còn phòng", en: "The app answers about the room" },
    },
    change: {
        title: { vi: "Khách ở thêm một đêm", en: "Stays one night longer" },
        summary: {
            vi: "Đặt hai đêm rồi đổi thành ba đêm. App phải sửa đúng đơn cũ, không tạo đơn mới.",
            en: "Two nights become three. The app has to change the same booking, not make a new one.",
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
    soldOut: {
        title: { vi: "Hết phòng giường đôi", en: "The double room sells out" },
        summary: {
            vi: "Khách đặt phòng giường đôi cuối cùng. App phải báo Traveloka đóng bán phòng này, rồi trả lời khách đến sau.",
            en: "A guest books the last double room. The app has to tell Traveloka to stop selling it, then answer the next guest.",
        },
        closes: {
            vi: "App báo Traveloka hết phòng giường đôi",
            en: "The app tells Traveloka the double room is sold out",
        },
        looks: { vi: "Khách khác hỏi phòng đó", en: "Another guest asks about that room" },
        answers: { vi: "App trả lời đã hết phòng", en: "The app answers that it is sold out" },
    },
} as const
