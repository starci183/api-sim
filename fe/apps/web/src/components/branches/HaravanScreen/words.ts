import { amountDigits, shopClock, shopDate, shopPictureUrl, shopTime } from "@/modules/config"
import type { DeskData, DeskWords } from "@/modules/types"

/** The words of Haravan's app as the reader made them; empty before the records stand. */
export const haravanSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "haravan" ? desk.state.say : () => "")

/** A sum as the app writes it. */
export const haravanMoney = (say: DeskWords, value: string | number): string =>
    say("money", { sum: amountDigits(value) })

/** Where the shop's logo at Haravan is served; empty when the account has none. */
export const haravanLogo = (desk: DeskData): string =>
    desk.state?.vendor === "haravan" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""

/** How many orders wait to be verified. */
export const haravanWaiting = (desk: DeskData): number =>
    desk.state?.vendor === "haravan"
        ? desk.state.data.orders.filter((order) => order.confirmed_at === null && order.cancelled_at === null).length
        : 0

/** When an order was made: the word for today or the day, then the clock and its half of the day. */
export const haravanWhen = (say: DeskWords, instant: string, now: number): string => {
    const at = shopTime(instant)
    const half = say(at.getUTCHours() < 12 ? "am" : "pm")
    const day = shopDate(at) === shopDate(shopTime(now)) ? say("today") : shopDate(at)
    return `${day} ${shopClock(at)} ${half}`
}
