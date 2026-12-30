import type { DeskWords } from "@/modules/types"

const DAY_MS = 86_400_000
/** The hotels of the simulator stand in Vietnam. */
const ZONE_MS = 7 * 3_600_000

/** The day at the hotel of a calendar day or of an instant. */
const dayAtHotel = (date: string): string =>
    date.length > 10 ? new Date(Date.parse(date) + ZONE_MS).toISOString().slice(0, 10) : date

/** A night of a stay as a hotel app writes it, `25 Jun`; the month is the app's own word. */
export const hotelDay = (date: string, words: DeskWords): string => {
    const at = new Date(`${dayAtHotel(date)}T00:00:00Z`)
    return words("date", { day: at.getUTCDate(), month: words(`month.${at.getUTCMonth() + 1}`) })
}

/** A day with its weekday, `Sun, Jun 23`, and with the year too where `form` says so; for an app that writes them so. */
export const hotelWeekDay = (date: string, words: DeskWords, form: "longDate" | "shortDate"): string => {
    const at = new Date(`${dayAtHotel(date)}T00:00:00Z`)
    return words(form, {
        weekday: words(`weekday.${at.getUTCDay()}`),
        day: at.getUTCDate(),
        month: words(`month.${at.getUTCMonth() + 1}`),
        year: String(at.getUTCFullYear()),
    })
}

/** The time of day at the hotel, `14:05`. */
export const hotelTime = (at: string): string => new Date(Date.parse(at) + ZONE_MS).toISOString().slice(11, 16)

/** The nights between arriving and leaving. */
export const nightsOf = (stay: Readonly<Record<"checkIn" | "checkOut", string>>): number =>
    Math.round((Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / DAY_MS)

/** Today at the hotel, `YYYY-MM-DD`. */
export const hotelToday = (): string => new Date(Date.now() + ZONE_MS).toISOString().slice(0, 10)
