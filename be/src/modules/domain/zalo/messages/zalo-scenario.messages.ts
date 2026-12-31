/** The words of the stories at Zalo: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const ZALO_SCENARIO_WORDS = {
    takes: { vi: "App nhận tin của khách", en: "The app receives the customer's message" },
    replies: { vi: "App trả lời khách", en: "The app replies to the customer" },
    order: {
        title: { vi: "Hỏi còn hàng rồi chốt đơn", en: "Asks about stock, then orders" },
        summary: {
            vi: "Khách hỏi còn size không, app trả lời, khách chốt một áo và chờ app gửi thông tin chuyển khoản.",
            en: "A customer asks whether a size is in stock, the app replies, the customer orders one and waits for the payment details.",
        },
        asks: { vi: "Khách hỏi còn size M không", en: "The customer asks for size M" },
        question: "Áo thun trắng bên mình còn size M không ạ?",
        offer: "Dạ còn ạ, áo 350.000đ. Bạn lấy mấy cái để em lên đơn?",
        orders: { vi: "Khách chốt một áo", en: "The customer orders one" },
        one: "Lấy mình một cái nha",
        details: { vi: "App gửi thông tin đơn", en: "The app sends the order details" },
        order: "Đơn DH1042: 1 áo thun trắng size M, 350.000đ. Bạn chuyển khoản, nội dung ghi DH1042 giúp em nhé.",
        promises: { vi: "Khách hẹn chuyển khoản", en: "The customer promises to pay" },
        promise: "Ok, mình chuyển liền đây",
    },
    photo: {
        title: { vi: "Khách gửi ảnh hỏi mẫu", en: "Sends a photo to ask for a style" },
        summary: {
            vi: "Khách nhắn một câu, gửi kèm tấm ảnh rồi cho số đo. Xem app có đọc được tin có ảnh không.",
            en: "A customer writes a line, sends a photo and then gives their measurements. See whether the app can read a message with a picture.",
        },
        looks: { vi: "Khách tìm một mẫu áo", en: "The customer looks for a style" },
        request: "Mình đang tìm mẫu áo giống trong hình này",
        sends: { vi: "Khách gửi một tấm ảnh", en: "The customer sends a photo" },
        arrives: { vi: "App nhận tấm ảnh", en: "The app receives the photo" },
        askSize: "Dạ mẫu này bên em còn ạ. Bạn cho em chiều cao, cân nặng để em chọn size nhé.",
        measures: { vi: "Khách cho số đo", en: "The customer gives their measurements" },
        size: "Mình cao 1m60, nặng 50 ký",
        suggests: { vi: "App tư vấn size", en: "The app suggests a size" },
        suggestion: "Dạ bạn mặc size S là vừa đẹp ạ. Em giữ cho bạn một cái nhé?",
    },
    follow: {
        title: { vi: "Khách bấm Quan tâm, nhận lời chào", en: "Follows the account and is greeted" },
        summary: {
            vi: "Một người vừa bấm Quan tâm trang Zalo của cửa hàng. App gửi lời chào, người đó hỏi tiếp.",
            en: "Somebody has just followed the shop's Zalo account. The app greets them and they ask a question.",
        },
        before: { vi: "Khách chưa quan tâm trang", en: "The customer does not follow the shop yet" },
        follows: { vi: "Khách bấm Quan tâm", en: "The customer follows the shop" },
        learns: { vi: "App biết có người quan tâm mới", en: "The app learns of the new follower" },
        greets: { vi: "App gửi lời chào", en: "The app sends a greeting" },
        greeting: {
            goods: "Chào bạn, cảm ơn bạn đã quan tâm tiệm! Bạn cần tìm gì cứ nhắn em nhé.",
            hotel: "Chào bạn, cảm ơn bạn đã quan tâm khách sạn! Bạn cần đặt phòng hay hỏi gì cứ nhắn em nhé.",
            dealer: "Chào bạn, cảm ơn bạn đã quan tâm đại lý! Bạn muốn xem xe hay lái thử cứ nhắn em nhé.",
        },
        asks: { vi: "Khách hỏi tiếp", en: "The customer asks a question" },
        question: {
            goods: "Tiệm có mẫu nào mới về không?",
            hotel: "Cuối tuần này còn phòng không ạ?",
            dealer: "Đại lý có mẫu xe nào mới về không?",
        },
        news: {
            goods: "Dạ tuần này có áo sơ mi linen và váy hoa ạ. Bạn thích kiểu nào để em gửi hình?",
            hotel: "Dạ cuối tuần còn phòng đôi và phòng gia đình ạ. Bạn đi mấy người, ở mấy đêm để em giữ phòng?",
            dealer: "Dạ mẫu mới đã có xe trưng bày ạ. Bạn muốn qua xem hay đăng ký lái thử hôm nào?",
        },
    },
    afterHours: {
        title: { vi: "Khách nhắn khi đã hết giờ làm", en: "Writes when the shop is closed" },
        summary: {
            vi: "Khách nhắn khuya và cần đổi điều đã hẹn. Xem app có lời nhắn ngoài giờ không. Đồng hồ không bị đổi: app thấy giờ hiện tại.",
            en: "A customer writes late at night and wants to change something. See whether the app has an after-hours reply. The clock is not moved: the app sees the present time.",
        },
        writes: { vi: "Khách nhắn lúc khuya", en: "The customer writes late at night" },
        message: {
            goods: "Khuya rồi không biết tiệm còn ai trực không, mình muốn đổi size áo",
            hotel: "Khuya rồi không biết còn ai trực không, mình muốn đổi ngày nhận phòng",
            dealer: "Khuya rồi không biết còn ai trực không, mình muốn đổi lịch lái thử",
        },
        closes: { vi: "App báo đã hết giờ làm", en: "The app says that the shop is closed" },
        closed: {
            goods: "Dạ tiệm nghỉ lúc 21 giờ ạ. Sáng mai 8 giờ nhân viên sẽ nhắn lại bạn ngay.",
            hotel: "Dạ bộ phận đặt phòng nghỉ lúc 21 giờ ạ. Sáng mai 8 giờ nhân viên sẽ nhắn lại bạn ngay.",
            dealer: "Dạ đại lý nghỉ lúc 21 giờ ạ. Sáng mai 8 giờ nhân viên sẽ nhắn lại bạn ngay.",
        },
        leaves: { vi: "Khách để lại mã", en: "The customer leaves their code" },
        code: {
            goods: "Vậy mai nhắn mình nha, đơn DH1031",
            hotel: "Vậy mai nhắn mình nha, mã đặt phòng DP1031",
            dealer: "Vậy mai nhắn mình nha, mã lịch hẹn LH1031",
        },
    },
} as const
