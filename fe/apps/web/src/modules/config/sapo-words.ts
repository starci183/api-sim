import { amountDigits } from "./amount"
import { shopClock, shopDate, shopTime } from "./shop-time"

/** How a word of the app is asked for. */
type Say = (key: string, values?: Readonly<Record<string, string | number | Date>>) => string
/** A sum as the app writes it. */
export const sapoMoney = (say: Say, value: string | number): string => say("money", { sum: amountDigits(value) })

/** `30/12/2026 10:15` of a stored instant. */
export const sapoMoment = (instant: string): string => `${shopDate(shopTime(instant))} ${shopClock(shopTime(instant))}`
