/** The simulated shops stand in Vietnam: an instant read with `getUTC*` on this date gives the shop's clock and day. */
export const shopTime = (instant: number | string): Date => new Date(new Date(instant).getTime() + 7 * 3_600_000)

const two = (value: number): string => String(value).padStart(2, "0")

/** `30/12` of a shop time. */
export const shopShortDay = (at: Date): string => `${two(at.getUTCDate())}/${two(at.getUTCMonth() + 1)}`

/** `30/12/2026` of a shop time. */
export const shopDate = (at: Date): string => `${shopShortDay(at)}/${at.getUTCFullYear()}`

/** `10:15` of a shop time. */
export const shopClock = (at: Date): string => `${two(at.getUTCHours())}:${two(at.getUTCMinutes())}`
