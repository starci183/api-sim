/** The words of the stories at Google: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const GOOGLE_SCENARIO_WORDS = {
    reads: {
        vi: "App đọc được đánh giá và trả lời, chờ tối đa 2 phút",
        en: "The app reads the review and replies, within 2 minutes",
    },
    praise: {
        title: { vi: "Khách khen 5 sao", en: "Praises with 5 stars" },
        summary: {
            vi: "Khách để lại 5 sao kèm lời khen. Google không gửi webhook: app phải tự đọc danh sách đánh giá rồi trả lời.",
            en: "A customer leaves 5 stars and kind words. Google sends no webhook: the app has to read the list of reviews by itself and reply.",
        },
        writes: { vi: "Khách viết đánh giá 5 sao", en: "The customer writes a 5-star review" },
        words: {
            goods: "Áo đẹp, đúng size, nhân viên tư vấn nhiệt tình. Sẽ quay lại!",
            hotel: "Phòng sạch, view đẹp, lễ tân nhiệt tình. Sẽ quay lại!",
            dealer: "Tư vấn kỹ, lái thử thoải mái, thủ tục nhanh. Rất hài lòng!",
        },
        thanks: {
            goods: "Tiệm cảm ơn bạn nhiều! Hẹn gặp lại bạn ở lần mua sau nhé.",
            hotel: "Khách sạn cảm ơn bạn nhiều! Hẹn gặp lại bạn ở kỳ nghỉ sau nhé.",
            dealer: "Đại lý cảm ơn bạn nhiều! Chúc bạn đi xe vui và an toàn.",
        },
    },
    complaint: {
        title: { vi: "Khách chê 1 sao rồi sửa lên 4 sao", en: "Gives 1 star, then changes it to 4" },
        summary: {
            vi: "Khách bực vì phải chờ lâu. App trả lời xin lỗi, khách đổi ý và sửa lại chính đánh giá đó thành 4 sao.",
            en: "A customer is angry about a long wait. The app replies with an apology and the customer changes that same review to 4 stars.",
        },
        writes: { vi: "Khách viết đánh giá 1 sao", en: "The customer writes a 1-star review" },
        words: {
            goods: "Chờ 30 phút mới có người tính tiền, quá thất vọng.",
            hotel: "Chờ 30 phút mới được nhận phòng, quá thất vọng.",
            dealer: "Chờ 30 phút mới có người tư vấn, quá thất vọng.",
        },
        sorry: {
            goods: "Tiệm xin lỗi vì để bạn phải chờ. Cuối tuần tiệm đã thêm người ở quầy, mong bạn cho tiệm cơ hội phục vụ lại.",
            hotel: "Khách sạn xin lỗi vì để bạn phải chờ. Cuối tuần chúng tôi đã thêm người ở quầy lễ tân, mong được đón bạn lại.",
            dealer: "Đại lý xin lỗi vì để bạn phải chờ. Cuối tuần chúng tôi đã thêm người tư vấn, mong được đón bạn lại.",
        },
        edits: { vi: "Khách sửa thành 4 sao", en: "The customer changes it to 4 stars" },
        better: {
            goods: "Tiệm có nhắn xin lỗi và lần sau ghé thì nhanh hơn nhiều. Tăng lên 4 sao.",
            hotel: "Khách sạn có nhắn xin lỗi và lần sau tới nhận phòng nhanh hơn nhiều. Tăng lên 4 sao.",
            dealer: "Đại lý có nhắn xin lỗi và lần sau tới được tiếp ngay. Tăng lên 4 sao.",
        },
    },
    stars: {
        title: { vi: "Khách chỉ chấm 3 sao, không viết gì", en: "Leaves 3 stars without a word" },
        summary: {
            vi: "Đánh giá chỉ có sao thì API không trả về phần nhận xét. Xem app có xử lý được và hỏi thăm khách không.",
            en: "For a review of stars only the API answers no comment at all. See whether the app copes and asks the customer how it went.",
        },
        gives: { vi: "Khách chấm 3 sao, không ghi nhận xét", en: "The customer gives 3 stars and no words" },
        asks: {
            goods: "Cảm ơn bạn đã ghé tiệm. Có điều gì chưa vừa ý, bạn nhắn cho tiệm biết với nhé.",
            hotel: "Cảm ơn bạn đã nghỉ tại khách sạn. Có điều gì chưa vừa ý, bạn nhắn cho chúng tôi biết nhé.",
            dealer: "Cảm ơn bạn đã ghé đại lý. Có điều gì chưa vừa ý, bạn nhắn cho chúng tôi biết nhé.",
        },
    },
} as const
