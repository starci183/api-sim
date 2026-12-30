import { amountDigits, shopClock, shopDate, shopPictureUrl, shopTime } from "@/modules/config"
import type { DeskData, DeskWords } from "@/modules/types"

/** The words of Sapo's app as the reader made them; empty before the records stand. */
export const sapoSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "sapo" ? desk.state.say : () => "")

/** A sum as the app writes it. */
export const sapoMoney = (say: DeskWords, value: string | number): string => say("money", { sum: amountDigits(value) })

/** Where the shop's logo at Sapo is served; empty when the account has none. */
export const sapoLogo = (desk: DeskData): string =>
    desk.state?.vendor === "sapo" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""

/** `30/12/2026 10:15` of a stored instant. */
export const sapoMoment = (instant: string): string => `${shopDate(shopTime(instant))} ${shopClock(shopTime(instant))}`
