/** The words of the stories at Telegram: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const TELEGRAM_SCENARIO_WORDS = {
    takes: { vi: "App nhận tin của khách", en: "The app receives the customer's message" },
    booking: {
        title: { vi: "Mở bot rồi đặt lịch", en: "Opens the bot and books a visit" },
        summary: {
            vi: "Khách bấm Bắt đầu, bot chào, khách đặt lịch chiều thứ bảy và cho số người.",
            en: "A customer presses Start, the bot greets them, and they book a time for Saturday afternoon.",
        },
        starts: { vi: "Khách bấm Bắt đầu", en: "The customer presses Start" },
        opened: { vi: "App nhận lệnh /start", en: "The app receives /start" },
        greets: { vi: "Bot chào khách", en: "The bot greets the customer" },
        hello: {
            goods: "Chào bạn, mình là trợ lý của tiệm. Bạn muốn xem hàng mới hay đặt lịch thử đồ?",
            hotel: "Chào bạn, mình là trợ lý của khách sạn. Bạn muốn hỏi phòng hay đặt lịch nhận phòng sớm?",
            dealer: "Chào bạn, mình là trợ lý của đại lý. Bạn muốn xem giá xe hay đặt lịch lái thử?",
        },
        books: { vi: "Khách xin đặt lịch", en: "The customer asks for a time" },
        request: {
            goods: "Cho mình đặt lịch thử đồ chiều thứ bảy, khoảng 15 giờ",
            hotel: "Cho mình đặt phòng tối thứ bảy, khoảng 15 giờ mình tới",
            dealer: "Cho mình đặt lịch lái thử chiều thứ bảy, khoảng 15 giờ",
        },
        asks: { vi: "Bot hỏi số người", en: "The bot asks how many people" },
        howMany: {
            goods: "Dạ 15 giờ thứ bảy còn chỗ ạ. Bạn đi mấy người để tiệm chuẩn bị phòng thử?",
            hotel: "Dạ thứ bảy còn phòng ạ. Bạn đi mấy người để em xếp phòng?",
            dealer: "Dạ 15 giờ thứ bảy còn lịch ạ. Bạn đi mấy người để đại lý chuẩn bị?",
        },
        answers: { vi: "Khách trả lời", en: "The customer answers" },
        two: "2 người nha",
        confirms: { vi: "Bot xác nhận lịch", en: "The bot confirms" },
        done: {
            goods: "Đã giữ lịch cho bạn: thứ bảy, 15 giờ, 2 người. Hẹn gặp bạn tại tiệm!",
            hotel: "Đã giữ phòng cho bạn: thứ bảy, nhận lúc 15 giờ, 2 người. Hẹn gặp bạn!",
            dealer: "Đã giữ lịch lái thử cho bạn: thứ bảy, 15 giờ, 2 người. Hẹn gặp bạn tại đại lý!",
        },
    },
    buttons: {
        title: { vi: "Bấm nút ngay trong tin nhắn", en: "Presses a button in a message" },
        summary: {
            vi: "Khách hỏi về điều đã đặt, bot gửi tin có nút để chọn. Khách bấm nút, app phải trả lời lượt bấm để nút thôi quay.",
            en: "A customer asks about what they booked and the bot sends a message with buttons. They press one, and the app has to answer the press or the button keeps spinning.",
        },
        asks: { vi: "Khách hỏi về điều đã đặt", en: "The customer asks about what they booked" },
        question: {
            goods: "Đơn DH1042 của mình tới đâu rồi?",
            hotel: "Phòng DP1042 của mình xác nhận chưa ạ?",
            dealer: "Lịch lái thử LH1042 của mình xác nhận chưa ạ?",
        },
        offers: { vi: "Bot gửi tin có nút bấm", en: "The bot sends a message with buttons" },
        choose: {
            goods: "Đơn DH1042 đang trên đường giao, dự kiến tới trong hôm nay. Bạn muốn làm gì tiếp?",
            hotel: "Phòng DP1042 đã xác nhận, nhận phòng hôm nay từ 14 giờ. Bạn muốn làm gì tiếp?",
            dealer: "Lịch LH1042 đã xác nhận, lái thử hôm nay lúc 15 giờ. Bạn muốn làm gì tiếp?",
        },
        track: {
            goods: "Xem hành trình",
            hotel: "Xem chỉ đường",
            dealer: "Xem chỉ đường",
        },
        change: {
            goods: "Đổi giờ nhận",
            hotel: "Đổi giờ nhận",
            dealer: "Đổi giờ hẹn",
        },
        presses: { vi: "Khách bấm nút đầu tiên", en: "The customer presses the first button" },
        pressed: { vi: "App nhận lượt bấm", en: "The app receives the press" },
        answersPress: { vi: "App trả lời lượt bấm", en: "The app answers the press" },
        journey: {
            goods: "10:20 rời kho, 13:05 tới bưu cục quận 3. Người giao sẽ gọi trước khi tới.",
            hotel: "Khách sạn cách bến xe 10 phút đi taxi. Lễ tân trực cả đêm, bạn tới muộn vẫn được.",
            dealer: "Đại lý có chỗ đậu xe trước cửa. Nhân viên sẽ gọi bạn trước giờ hẹn.",
        },
    },
    block: {
        title: { vi: "Khách chặn bot rồi mở lại", en: "Blocks the bot, then comes back" },
        summary: {
            vi: "Khách chặn bot: app phải biết để thôi gửi tin. Sau đó khách mở lại và nhắn tiếp.",
            en: "A customer blocks the bot, and the app has to know so that it stops writing. Later they unblock it and write again.",
        },
        starts: { vi: "Khách mở bot", en: "The customer opens the bot" },
        blocks: { vi: "Khách chặn bot", en: "The customer blocks the bot" },
        learnsBlock: { vi: "App biết mình bị chặn", en: "The app learns that it is blocked" },
        unblocks: { vi: "Khách bỏ chặn", en: "The customer unblocks the bot" },
        learnsBack: { vi: "App biết khách đã quay lại", en: "The app learns that the customer is back" },
        writes: { vi: "Khách nhắn lại", en: "The customer writes again" },
        back: {
            goods: "Lúc nãy mình bấm nhầm. Tuần này tiệm có giảm giá không?",
            hotel: "Lúc nãy mình bấm nhầm. Tuần này có khuyến mãi phòng không?",
            dealer: "Lúc nãy mình bấm nhầm. Tháng này mua xe có ưu đãi gì không?",
        },
        replies: { vi: "Bot trả lời khách", en: "The bot replies" },
        sale: {
            goods: "Dạ cuối tuần này áo khoác giảm 20% ạ. Bạn ghé tiệm hoặc nhắn em giữ size nhé.",
            hotel: "Dạ đặt 2 đêm trong tuần được giảm 15% ạ. Bạn cho em ngày ở để em giữ giá nhé.",
            dealer: "Dạ tháng này có hỗ trợ lệ phí trước bạ ạ. Bạn qua đại lý hoặc nhắn em gửi bảng giá nhé.",
        },
    },
} as const
