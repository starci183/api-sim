const DAY_MS = 86_400_000

/** The day of an instant, `YYYY-MM-DD`. */
export const bookingDay = (at: Date): string => at.toISOString().slice(0, 10)

/** The day `days` after an instant; a negative number goes back. */
export const bookingDayAfter = (at: Date, days: number): string => bookingDay(new Date(at.getTime() + days * DAY_MS))

/** The days a stay sleeps, the day of departure left out. */
export const bookingNights = (arrival: string, departure: string): ReadonlyArray<string> => {
    const from = Date.parse(arrival)
    const count = Math.max(0, Math.round((Date.parse(departure) - from) / DAY_MS))
    return Array.from({ length: count }, (_, index) => bookingDayAfter(new Date(from), index))
}

/** `YYYY-MM-DD HH:MM:SS` of an instant, as the reviews write their times. */
export const bookingStamp = (at: string): string => at.slice(0, 19).replace("T", " ")
