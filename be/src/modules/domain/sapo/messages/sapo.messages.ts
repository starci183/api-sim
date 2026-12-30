import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts: Vietnamese in both languages, since the made-up shop is Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.street": "12 đường Hoa Mẫu, phường Mẫu",
    "seed.province": "Hà Nội",
    "seed.cup": "Cốc sứ Mộc",
    "seed.cupBlue": "Xanh",
    "seed.cupWhite": "Trắng",
    "seed.basket": "Giỏ mây đan tay",
    "seed.basketSmall": "Cỡ nhỏ",
    "seed.description": "Sản phẩm mẫu, không có thật.",
    "seed.productType": "Đồ gia dụng",
    "seed.option": "Phân loại",
    "example.note": "Khách quen, thích giao buổi chiều.",
}

/** Display text of the Sapo codes and of the sample data. */
export const SAPO_MESSAGES: MessageBundle = {
    vi: {
        "errors.SAPO_INPUT_INVALID": "{{message}}",
        "errors.SAPO_PROFILE_MISSING": "{{message}}",
        "errors.SAPO_VARIANT_MISSING": "{{message}}",
        "errors.SAPO_ORDER_MISSING": "{{message}}",
        "errors.SAPO_ORDER_CANCELLED": "{{message}}",
        "errors.SAPO_STOCK_SHORT": "{{message}}",
        "errors.SAPO_PAID_ORDER_MISSING": "{{message}}",
        "errors.SAPO_PAGE_CLOSED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.SAPO_INPUT_INVALID": "{{message}}",
        "errors.SAPO_PROFILE_MISSING": "{{message}}",
        "errors.SAPO_VARIANT_MISSING": "{{message}}",
        "errors.SAPO_ORDER_MISSING": "{{message}}",
        "errors.SAPO_ORDER_CANCELLED": "{{message}}",
        "errors.SAPO_STOCK_SHORT": "{{message}}",
        "errors.SAPO_PAID_ORDER_MISSING": "{{message}}",
        "errors.SAPO_PAGE_CLOSED": "{{message}}",
        ...SEED,
    },
}
