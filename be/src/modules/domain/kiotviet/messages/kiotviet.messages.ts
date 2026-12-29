import type { MessageBundle } from "@modules/platform/i18n"

/** The sample data of the made-up store: Vietnamese in both languages. */
const SEED: Readonly<Record<string, string>> = {
    "seed.branchMain": "Chi nhánh Cầu Giấy",
    "seed.branchSecond": "Chi nhánh Đống Đa",
    "seed.addressMain": "12 Ngõ Mẫu, Cầu Giấy, Hà Nội",
    "seed.addressSecond": "5 Đường Thử, Đống Đa, Hà Nội",
    "seed.staffOne": "Lê Văn Thử",
    "seed.staffTwo": "Phạm Thị Mẫu",
    "seed.customerOne": "Trần Thị Mẫu",
    "seed.customerTwo": "Nguyễn Văn Thử",
    "seed.customerAddress": "5 Đường Thử, Đống Đa",
    "seed.location": "Hà Nội - Quận Đống Đa",
    "seed.ward": "Phường Láng Hạ",
    "seed.customerNote": "Thích nhận hàng buổi chiều",
    "seed.group": "Khách quen",
    "seed.categoryDrink": "Đồ uống",
    "seed.categoryCraft": "Đồ thủ công",
    "seed.productTea": "Trà sen mẫu",
    "seed.productTeaUnit": "hộp",
    "seed.productBasket": "Giỏ mây mẫu",
    "seed.productBasketUnit": "cái",
    "seed.productCup": "Cốc gốm mẫu",
    "seed.orderNote": "Giao sau 17h",
    "seed.bank": "Vietcombank",
    "example.customer": "Đỗ Thị Thử",
    "example.note": "Gọi trước khi giao",
    "status.invoiceDone": "Hoàn thành",
    "status.invoiceCancelled": "Đã hủy",
    "status.invoiceProcessing": "Đang xử lý",
    "status.invoiceUndelivered": "Không giao được",
    "status.orderDraft": "Phiếu tạm",
    "status.orderDelivering": "Đang giao hàng",
    "status.orderDone": "Hoàn thành",
    "status.orderCancelled": "Đã hủy",
    "status.paid": "Đã thanh toán",
    "message.deleted": "Xóa dữ liệu thành công",
    "message.hookDeleted": "Hủy đăng ký webhook thành công",
    "message.ordersOff": "Thiết lập “Cho phép đặt hàng” đang không được bật.",
}

/** Display text of the KiotViet codes and of the sample data. */
export const KIOTVIET_MESSAGES: MessageBundle = {
    vi: { "errors.KIOTVIET_INPUT_INVALID": "{{message}}", ...SEED },
    en: { "errors.KIOTVIET_INPUT_INVALID": "{{message}}", ...SEED },
}
