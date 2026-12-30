import { amountDigits, shopPictureUrl } from "@/modules/config"
import type { DeskData, DeskWords } from "@/modules/types"

/** The words of Sapo's app as the reader made them; empty before the records stand. */
export const sapoSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "sapo" ? desk.state.say : () => "")

/** A sum as the app writes it. */
export const sapoMoney = (say: DeskWords, value: string | number): string => say("money", { sum: amountDigits(value) })

/** Where the shop's logo at Sapo is served; empty when the account has none. */
export const sapoLogo = (desk: DeskData): string =>
    desk.state?.vendor === "sapo" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""

/** The shop stands in Vietnam: an instant read with `getUTC*` on this date gives the shop's own clock and day. */
export const sapoShopTime = (instant: number | string): Date => new Date(new Date(instant).getTime() + 7 * 3_600_000)

const two = (value: number): string => String(value).padStart(2, "0")

/** `30/12` of a shop time. */
export const sapoShortDay = (at: Date): string => `${two(at.getUTCDate())}/${two(at.getUTCMonth() + 1)}`

/** `30/12/2026` of a shop time. */
export const sapoDate = (at: Date): string => `${sapoShortDay(at)}/${at.getUTCFullYear()}`

/** `30/12/2026 10:15` of a stored instant. */
export const sapoMoment = (instant: string): string => {
    const at = sapoShopTime(instant)
    return `${sapoDate(at)} ${two(at.getUTCHours())}:${two(at.getUTCMinutes())}`
}
