import { shopPictureUrl } from "@/modules/config"
import type { DeskData, DeskWords } from "@/modules/types"

/** The words of Sapo's app as the reader made them; empty before the records stand. */
export const sapoSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "sapo" ? desk.state.say : () => "")

/** A sum with its thousands apart; the app's own format, the same for every reader. */
const sapoDigits = (value: string | number): string => {
    const text = String(Math.round(Number(value)))
    const head = text.length % 3 || 3
    return [text.slice(0, head), ...(text.slice(head).match(/\d{3}/g) ?? [])].join(",")
}

/** A sum as the app writes it. */
export const sapoMoney = (say: DeskWords, value: string | number): string => say("money", { sum: sapoDigits(value) })

/** Where the shop's logo at Sapo is served; empty when the account has none. */
export const sapoLogo = (desk: DeskData): string =>
    desk.state?.vendor === "sapo" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""
