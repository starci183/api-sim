import type { DeskData, KiotVietDeskState, KiotVietProductData, KiotVietWords } from "@/modules/types"

/** The parsed store and the app's words, when the desk is KiotViet's. */
export const kiotvietOf = (desk: DeskData): KiotVietDeskState | null =>
    desk.state?.vendor === "kiotviet" ? desk.state : null

/** The words of the app with a `[name]` mark filled. */
export const filled = (words: KiotVietWords, key: string, name = ""): string =>
    (words[key] ?? "").replace("[name]", name)

/** Text as it is compared: no accents, no case. */
const plain = (text: string): string =>
    text.normalize("NFD").replaceAll(/\p{M}/gu, "").replaceAll(/[đĐ]/g, "d").toLowerCase().trim()

/** Whether what is typed stands in one of the fields. */
export const matches = (query: string, fields: ReadonlyArray<string>): boolean =>
    fields.some((field) => plain(field).includes(plain(query)))

/** The goods a typed name, code or bar code finds. */
export const productsFound = (
    products: ReadonlyArray<KiotVietProductData>,
    query: string,
): ReadonlyArray<KiotVietProductData> => products.filter((each) => matches(query, [each.name, each.code, each.barCode]))

/** A sum with its thousands parted by commas, as the app writes it. */
export const moneyOf = (value: number): string => {
    const digits = String(value)
    return digits.length <= 3 ? digits : `${moneyOf(Number(digits.slice(0, -3)))},${digits.slice(-3)}`
}
