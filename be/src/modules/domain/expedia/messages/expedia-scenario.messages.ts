/** The words of the stories at Expedia: titles in both languages; what people write is Vietnamese, as the invented hotel is. */
export const EXPEDIA_SCENARIO_WORDS = {
    takes: { vi: "App nhận tin của khách", en: "The app receives the guest's message" },
    hinted: { vi: "App nhận báo đơn đặt phòng", en: "The app receives the booking note" },
    replies: { vi: "App trả lời khách", en: "The app answers the guest" },
    late: {
        title: { vi: "Khách báo đến muộn", en: "A guest arrives late" },
        summary: {
            vi: "Khách đã đặt phòng nhắn rằng sẽ đến muộn. Xem app có nhận được tin và trả lời không.",
            en: "A guest with a booking says they will be late. See whether the app gets the message and answers.",
        },
        writes: { vi: "Khách báo đến lúc 1 giờ sáng", en: "The guest says they arrive at 1 am" },
        message: "Mình đến muộn, khoảng 1 giờ sáng được không?",
        thanks: { vi: "Khách cảm ơn", en: "The guest says thanks" },
        thank: "Cảm ơn khách sạn nhiều nha",
    },
    booking: {
        title: { vi: "Đơn mới, khách hỏi giờ nhận phòng", en: "A new booking, then a question" },
        summary: {
            vi: "Khách đặt phòng rồi hỏi giờ nhận phòng. App được báo đơn mới và xác nhận đơn.",
            en: "A guest books and then asks about check-in. The app hears of the new reservation and confirms it.",
        },
        books: { vi: "Khách đặt phòng hai đêm", en: "The guest books two nights" },
        confirms: { vi: "App xác nhận đơn đặt phòng", en: "The app confirms the reservation" },
        asks: { vi: "Khách hỏi giờ nhận phòng", en: "The guest asks about check-in" },
        question: "Cho mình hỏi mấy giờ được nhận phòng vậy?",
    },
    cancel: {
        title: { vi: "Khách huỷ rồi hỏi hoàn tiền", en: "Cancels, then asks about the money" },
        summary: {
            vi: "Khách huỷ đơn rồi nhắn hỏi có được hoàn tiền không. Xem app có thấy đơn đã huỷ và trả lời không.",
            en: "A guest cancels and then asks about a refund. See whether the app notices the cancellation and answers.",
        },
        books: { vi: "Khách đặt phòng", en: "The guest books" },
        cancels: { vi: "Khách huỷ đơn", en: "The guest cancels" },
        asks: { vi: "Khách hỏi hoàn tiền", en: "The guest asks about a refund" },
        question: "Mình vừa huỷ đơn, khi nào mình được hoàn tiền vậy?",
    },
} as const
