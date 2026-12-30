/** The words of the stories at Booking.com: titles in both languages; what people write is Vietnamese. */
export const BOOKING_SCENARIO_WORDS = {
    books: { vi: "Khách đặt phòng hai đêm", en: "The guest books two nights" },
    acknowledges: { vi: "App lấy đơn và xác nhận đã nhận", en: "The app fetches the reservation and acknowledges it" },
    takes: { vi: "App nhận tin của khách", en: "The app receives the guest's message" },
    arrival: {
        title: { vi: "Có đơn đặt phòng mới", en: "A new reservation" },
        summary: {
            vi: "Booking.com không báo khi có đơn, app phải tự hỏi. Quá 30 phút chưa xác nhận, chỗ nghỉ nhận email dự phòng.",
            en: "Booking.com sends no notice of a reservation, so the app has to ask. Unacknowledged for 30 minutes, it goes to the property by e-mail.",
        },
    },
    dates: {
        title: { vi: "Khách đổi số đêm", en: "The guest changes the nights" },
        summary: {
            vi: "Khách đặt hai đêm rồi đổi thành ba. Xem app có lấy đơn thay đổi và xác nhận lần nữa không.",
            en: "A guest books two nights and makes it three. See whether the app fetches the change and acknowledges again.",
        },
        changes: { vi: "Khách đổi thành ba đêm", en: "The guest makes it three nights" },
        again: { vi: "App lấy đơn thay đổi và xác nhận", en: "The app fetches the change and acknowledges it" },
    },
    cancel: {
        title: { vi: "Khách huỷ đơn", en: "The guest cancels" },
        summary: {
            vi: "Khách đặt phòng rồi huỷ. Xem app có nhận ra đơn đã huỷ không.",
            en: "A guest books and then cancels. See whether the app notices that the reservation is cancelled.",
        },
        cancels: { vi: "Khách huỷ đơn", en: "The guest cancels the reservation" },
        again: { vi: "App lấy đơn huỷ và xác nhận", en: "The app fetches the cancellation and acknowledges it" },
    },
    stay: {
        title: { vi: "Khách hỏi trước khi đến, ở xong để lại đánh giá", en: "A question, a stay, a review" },
        summary: {
            vi: "Khách nhắn hỏi chỗ đậu xe, sau đó đánh giá. Xem app có trả lời cả tin nhắn lẫn đánh giá không.",
            en: "A guest asks about parking and later reviews the stay. See whether the app answers both.",
        },
        asks: { vi: "Khách hỏi chỗ đậu xe", en: "The guest asks about parking" },
        question: "Cho mình hỏi chỗ nghỉ có chỗ đậu ô tô không?",
        replies: { vi: "App trả lời khách", en: "The app answers the guest" },
        reviews: { vi: "Khách để lại đánh giá 9 điểm", en: "The guest leaves a review of 9" },
        liked: "Phòng sạch, chủ nhà trả lời nhanh, đậu xe thoải mái.",
        answers: { vi: "App trả lời đánh giá", en: "The app replies to the review" },
        approves: { vi: "Booking.com duyệt câu trả lời", en: "Booking.com approves the reply" },
    },
}
