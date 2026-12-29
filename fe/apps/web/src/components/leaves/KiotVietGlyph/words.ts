import type { DeskData, KiotVietDeskState, KiotVietWords } from "@/modules/types"

/** The parsed store and the app's words, when the desk is KiotViet's. */
export const kiotvietOf = (desk: DeskData): KiotVietDeskState | null =>
    desk.state?.vendor === "kiotviet" ? desk.state : null

/** The words of the app with a `[name]` mark filled. */
export const filled = (words: KiotVietWords, key: string, name = ""): string =>
    (words[key] ?? "").replace("[name]", name)

/** A sum with its thousands parted by commas, as the app writes it. */
export const moneyOf = (value: number): string => {
    const digits = String(value)
    return digits.length <= 3 ? digits : `${moneyOf(Number(digits.slice(0, -3)))},${digits.slice(-3)}`
}
