import { amountDigits } from "./amount"
import { shopClock, shopDate, shopTime } from "./shop-time"

/** How a word of the app is asked for. */
type Say = (key: string, values?: Readonly<Record<string, string | number | Date>>) => string
/** A sum as the app writes it. */
export const haravanMoney = (say: Say, value: string | number): string => say("money", { sum: amountDigits(value) })

/** When an order was made: the word for today or the day, then the clock and its half of the day. */
export const haravanWhen = (say: Say, instant: string, now: number): string => {
    const at = shopTime(instant)
    const half = say(at.getUTCHours() < 12 ? "am" : "pm")
    const day = shopDate(at) === shopDate(shopTime(now)) ? say("today") : shopDate(at)
    return `${day} ${shopClock(at)} ${half}`
}
