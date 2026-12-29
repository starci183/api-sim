/** What the stories at Sapo say, in both languages. */
export const SAPO_SCENARIO_WORDS = {
    heard: { vi: "App nhận webhook", en: "The app receives the webhook" },
    web: { vi: "Khách đặt hàng trên web", en: "The customer orders on the web" },
    paid: { vi: "Tiền của đơn về", en: "The money arrives" },
    titles: {
        order: { vi: "Đơn mới rồi thu tiền", en: "A new order, then its money" },
        refund: { vi: "Mua tại quầy rồi trả hàng, hoàn tiền", en: "A counter sale, refunded" },
        outOfStock: { vi: "Hết hàng, tiệm huỷ đơn", en: "Out of stock, the order is cancelled" },
        soldOut: { vi: "Quầy bán nốt, hết hàng", en: "The counter sells the last pieces" },
    },
    summaries: {
        order: {
            vi: "Khách đặt trên web rồi trả tiền. Xem app có nhận đơn và đánh dấu đã thu tiền không.",
            en: "A customer orders on the web and pays. See whether the app takes the order and marks it paid.",
        },
        refund: {
            vi: "Khách mua tại quầy rồi trả lại, tiệm hoàn tiền. Xem app có ghi giao dịch hoàn không.",
            en: "A customer buys at the counter and returns it; the shop refunds. See whether the app records the refund.",
        },
        outOfStock: {
            vi: "Khách đặt trên web nhưng tiệm không còn hàng để giao nên huỷ đơn. Xem app có huỷ theo không.",
            en: "A customer orders but the shop has nothing to send, so it cancels. See whether the app cancels too.",
        },
        soldOut: {
            vi: "Khách mua hết số còn lại của một mẫu ngay tại quầy. Xem app có trừ tồn kho không. Muốn chơi lại thì xoá dữ liệu để có lại hàng.",
            en: "A customer buys all that is left of one variant at the counter. See whether the app counts the stock down. Clear the data to play it again.",
        },
    },
    sells: { vi: "Khách mua tại quầy", en: "The customer buys at the counter" },
    buysAll: { vi: "Khách mua hết số còn lại", en: "The customer buys all that is left" },
    refunds: { vi: "Tiệm hoàn tiền", en: "The shop refunds" },
    cancels: { vi: "Tiệm huỷ đơn vì hết hàng", en: "The shop cancels for want of stock" },
}
