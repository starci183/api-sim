const DAY_MS = 86_400_000

/** The given and family name of a person. */
export interface LodgingName {
    /** The given name. */
    readonly given: string
    /** The family name. */
    readonly family: string
}

// the simulated hotels stand in Vietnam, which has no summer time
const HOTEL_ZONE_MS = 7 * 3_600_000

/** The calendar day at the hotel, `YYYY-MM-DD`, of an instant in milliseconds. */
export const lodgingDay = (at: number): string => new Date(at + HOTEL_ZONE_MS).toISOString().slice(0, 10)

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

/** A booked stay, with who booked it. */
export interface LodgingBooked {
    /** The vendor's id of it. */
    readonly id: string
    /** The person who booked. */
    readonly profileId: string
}

/** The id of a stay, or null for none. */
export type OptionalStayId = string | null

/** The id of the newest stay of a person, in a list kept newest first; null when the person booked none. */
export const lodgingNewestOf = (stays: ReadonlyArray<LodgingBooked>, profileId: string): OptionalStayId =>
    stays.find((stay) => stay.profileId === profileId)?.id ?? null
