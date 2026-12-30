import type { MessageBundle } from "@modules/platform/i18n"

/** The sample texts of the made-up company: Vietnamese in both languages, since its records are Vietnamese. */
const SEED: Readonly<Record<string, string>> = {
    "seed.accountRiver": "Gốm Sông Lam",
    "seed.accountCloud": "Tiệm Bánh Mây Trắng",
    "seed.city": "Đà Nẵng",
    "seed.cityOther": "Huế",
    "seed.jobBuyer": "Phụ trách mua hàng",
    "seed.jobOwner": "Chủ tiệm",
    "seed.leadCups": "Hỏi giá bộ ly gốm",
    "seed.leadCupsNote": "Cần báo giá 200 bộ làm quà Tết.",
    "seed.leadBaskets": "Đặt giỏ mây làm quà tặng",
    "seed.leadBasketsNote": "Muốn xem mẫu trước khi đặt.",
    "seed.dealCups": "200 bộ ly quà Tết",
    "seed.dealCakes": "Hộp bánh Trung thu cho nhân viên",
    "seed.dealStep": "Gửi báo giá",
    "seed.seller": "Nhân viên bán hàng",
    "seed.nameHa": "Thu Hà",
    "seed.familyLam": "Lâm",
    "seed.nameNam": "Hoài Nam",
    "seed.familyTran": "Trần",
    "seed.familyDo": "Đỗ",
    "seed.companyTea": "Quán Trà Lá Sen",
    "seed.nameBao": "Gia Bảo",
    "seed.familyVu": "Vũ",
    "example.lastname": "Phạm",
    "example.firstname": "Quỳnh",
    "example.account": "Xưởng Gỗ Đồi Thông",
    "example.leadSubject": "Muốn được tư vấn sản phẩm",
}

/** Display text of the Dynamics 365 codes and of the sample data. */
export const DYNAMICS365_MESSAGES: MessageBundle = {
    vi: {
        "errors.DYNAMICS365_INPUT_INVALID": "{{message}}",
        "errors.DYNAMICS365_RECORD_MISSING": "{{message}}",
        "errors.DYNAMICS365_PROFILE_MISSING": "{{message}}",
        "errors.DYNAMICS365_LEAD_CLOSED": "{{message}}",
        "errors.DYNAMICS365_LAST_NAME_MISSING": "{{message}}",
        "errors.DYNAMICS365_NAME_MISSING": "{{message}}",
        "errors.DYNAMICS365_OPPORTUNITY_CLOSED": "{{message}}",
        "errors.DYNAMICS365_NOTHING_CHANGED": "{{message}}",
        "errors.DYNAMICS365_CALL_REFUSED": "{{message}}",
        ...SEED,
    },
    en: {
        "errors.DYNAMICS365_INPUT_INVALID": "{{message}}",
        "errors.DYNAMICS365_RECORD_MISSING": "{{message}}",
        "errors.DYNAMICS365_PROFILE_MISSING": "{{message}}",
        "errors.DYNAMICS365_LEAD_CLOSED": "{{message}}",
        "errors.DYNAMICS365_LAST_NAME_MISSING": "{{message}}",
        "errors.DYNAMICS365_NAME_MISSING": "{{message}}",
        "errors.DYNAMICS365_OPPORTUNITY_CLOSED": "{{message}}",
        "errors.DYNAMICS365_NOTHING_CHANGED": "{{message}}",
        "errors.DYNAMICS365_CALL_REFUSED": "{{message}}",
        ...SEED,
    },
}
