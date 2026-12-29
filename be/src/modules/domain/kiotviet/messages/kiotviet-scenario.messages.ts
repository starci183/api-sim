/** The words of the stories at KiotViet: titles in both languages; what people write is Vietnamese, as the invented shop is. */
export const KIOTVIET_SCENARIO_WORDS = {
    takesOrder: { vi: "App nhận được đơn đặt", en: "The app is told of the order" },
    takesInvoice: { vi: "App nhận được hoá đơn", en: "The app is told of the invoice" },
    takesStock: { vi: "App nhận được số tồn mới", en: "The app is told of the new stock" },
    takesCustomer: { vi: "App nhận được thông tin khách", en: "The app is told of the customer" },
    order: {
        title: { vi: "Đơn mới, khách đến lấy", en: "A new order, then collected" },
        summary: {
            vi: "Nhân viên nhận đơn đặt, ít lâu sau khách đến lấy và trả tiền. App phải biết có đơn mới, rồi biết đơn đã thành hoá đơn.",
            en: "The staff takes an order and the customer collects and pays a little later. The app has to learn of the new order, then that it became an invoice.",
        },
        takes: { vi: "Nhân viên nhận đơn đặt cho khách", en: "The staff takes an order" },
        collects: { vi: "Khách đến lấy hàng, trả tiền mặt", en: "The customer collects and pays in cash" },
    },
    lowStock: {
        title: { vi: "Hàng sắp hết, rồi nhập thêm", en: "Stock runs low, then goods arrive" },
        summary: {
            vi: "Bán một lúc nhiều món làm tồn kho còn rất ít, sau đó cửa hàng nhập thêm. App phải cập nhật số còn lại cả hai lần.",
            en: "A large sale leaves very little in stock, then the store receives more. The app has to update what is left both times.",
        },
        sells: { vi: "Khách mua gần hết hàng trong kho", en: "A customer buys most of what is in stock" },
        receives: { vi: "Cửa hàng nhập thêm 30 món", en: "The store receives 30 more" },
    },
    cancelled: {
        title: { vi: "Huỷ hoá đơn vừa bán", en: "An invoice is cancelled" },
        summary: {
            vi: "Thu ngân bán xong thì khách đổi ý, hoá đơn bị huỷ và hàng về kho. App không được tính hoá đơn đã huỷ vào doanh thu.",
            en: "The customer changes their mind right after the sale: the invoice is cancelled and the goods return. The app must not count it as revenue.",
        },
        sells: { vi: "Thu ngân bán một món", en: "The cashier sells an item" },
        cancels: {
            vi: "Khách đổi ý, thu ngân huỷ hoá đơn",
            en: "The customer changes their mind and the invoice is cancelled",
        },
    },
    newCustomer: {
        title: { vi: "Khách mới", en: "A new customer" },
        summary: {
            vi: "Nhân viên thêm một khách mới rồi bổ sung ghi chú. App phải tạo khách, sau đó cập nhật đúng người, không tạo trùng.",
            en: "The staff adds a new customer and then a note. The app has to create the customer, then update the same one rather than make a second.",
        },
        adds: { vi: "Nhân viên thêm khách mới", en: "The staff adds a customer" },
        edits: {
            vi: "Nhân viên ghi thêm: thích trà ít ngọt",
            en: "The staff notes that they like their tea less sweet",
        },
    },
    name: "Đỗ Thị Hạnh",
    phone: "0900000606",
    note: "Thích trà ít ngọt",
} as const
