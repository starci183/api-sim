const DAY_MS = 86_400_000

/** The given and family name of a person. */
export interface LodgingName {
    /** The given name. */
    readonly given: string
    /** The family name. */
    readonly family: string
}

/** The calendar day, `YYYY-MM-DD`, of an instant in milliseconds. */
export const lodgingDay = (at: number): string => new Date(at).toISOString().slice(0, 10)

/** The calendar days from check-in up to the day before check-out. */
export const lodgingNights = (checkIn: string, checkOut: string): Array<string> => {
    const start = Date.parse(`${checkIn}T00:00:00Z`)
    const count = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - start) / DAY_MS)
    return Array.from({ length: count }, (_, index) => lodgingDay(start + index * DAY_MS))
}

/** The two parts of a Vietnamese name: the last word is the given name. */
export const lodgingName = (name: string): LodgingName => {
    const words = name.split(" ")
    return { given: words.at(-1) ?? "", family: words.slice(0, -1).join(" ") }
}
