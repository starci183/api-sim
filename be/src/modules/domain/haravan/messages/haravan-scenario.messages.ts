/** The words of the stories at Haravan, in both languages. */
export const HARAVAN_SCENARIO_WORDS = {
    takes: { vi: "App nhận webhook", en: "The app receives the webhook" },
    order: {
        title: { vi: "Có đơn mới", en: "A new order" },
        summary: {
            vi: "Khách đặt một món trên web của tiệm. Xem app có nhận và ghi đơn không.",
            en: "A customer orders one item on the shop's web. See whether the app takes and records the order.",
        },
        orders: { vi: "Khách đặt hàng trên web", en: "The customer orders on the web" },
    },
    soldOut: {
        title: { vi: "Khách mua nốt, hết hàng", en: "The last pieces are bought" },
        summary: {
            vi: "Khách đặt toàn bộ số còn lại của một mẫu. Xem app có biết mẫu đó đã hết không. Muốn chơi lại thì xoá dữ liệu để có lại hàng.",
            en: "A customer orders everything left of one variant. See whether the app knows it is sold out. Clear the data to play it again.",
        },
        buys: { vi: "Khách đặt hết số còn lại", en: "The customer orders all that is left" },
    },
    cancelled: {
        title: { vi: "Khách đổi ý, huỷ đơn", en: "The customer cancels" },
        summary: {
            vi: "Khách đặt rồi đổi ý, nhân viên huỷ đơn. Xem app có huỷ theo không.",
            en: "A customer orders, changes their mind and staff cancel the order. See whether the app cancels it too.",
        },
        orders: { vi: "Khách đặt hàng", en: "The customer orders" },
        cancels: { vi: "Nhân viên huỷ đơn", en: "Staff cancel the order" },
    },
    refunded: {
        title: { vi: "Thu tiền rồi hoàn lại", en: "Paid, then refunded" },
        summary: {
            vi: "Đơn đã thu tiền, sau đó tiệm hoàn tiền cho khách. Xem app có ghi cả hai lần không.",
            en: "An order is paid and the shop then gives the money back. See whether the app records both.",
        },
        orders: { vi: "Khách đặt hàng", en: "The customer orders" },
        pays: { vi: "Tiền của đơn về", en: "The money arrives" },
        refunds: { vi: "Tiệm hoàn tiền", en: "The shop refunds" },
    },
}
