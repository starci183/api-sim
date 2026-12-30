import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts of the accounting books: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "status.0": "Chưa lập",
    "status.1": "Đã lập",
    "status.3": "Không thành công",
    "seed.branch": "Chi nhánh chính",
    "seed.warehouse": "Kho chính",
    "seed.unitPiece": "Cái",
    "seed.unitTime": "Lần",
    "seed.customerCompany": "Công ty TNHH Gốm Sông Lam",
    "seed.customerPerson": "Lê Thị Hạnh",
    "seed.supplier": "Công ty Cổ phần Vải Đồi Chè",
    "seed.address": "18 Đường Thử Nghiệm, Vinh",
    "seed.goods": "Ly gốm",
    "seed.goodsSecond": "Khăn trải bàn",
    "seed.service": "Gói quà",
    "example.customer": "Công ty TNHH Mật Ong Rừng",
    "example.item": "Bình hoa nhỏ",
    "example.failure": "Thiếu tài khoản hạch toán",
}

/** Display text of the MISA AMIS codes and of the sample data. */
export const MISA_MESSAGES: MessageBundle = {
    vi: {
        "errors.MISA_INPUT_INVALID": "{{message}}",
        "errors.MISA_REQUEST_MISSING": "{{message}}",
        "errors.MISA_ENTRY_MISSING": "{{message}}",
        "errors.MISA_REQUEST_BOOKED": "{{message}}",
        "errors.MISA_VOUCHER_MISSING": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.MISA_INPUT_INVALID": "{{message}}",
        "errors.MISA_REQUEST_MISSING": "{{message}}",
        "errors.MISA_ENTRY_MISSING": "{{message}}",
        "errors.MISA_REQUEST_BOOKED": "{{message}}",
        "errors.MISA_VOUCHER_MISSING": "{{message}}",
        ...SEED,
    },
}
