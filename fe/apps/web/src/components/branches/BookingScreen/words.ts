import type { BookingStateData, DeskData, DeskWords } from "@/modules/types"

/** The property's clock stands seven hours ahead of UTC. */
const PROPERTY_AHEAD_MS = 7 * 60 * 60 * 1000

/** The words of the app as the reader made them; empty before the records stand. */
export const bookingSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "booking" ? desk.state.say : () => "")

/** The property's records, or null before they stand. */
export const bookingData = (desk: DeskData): BookingStateData | null =>
    desk.state?.vendor === "booking" ? desk.state.data : null

/** The first letters of the first and the last word of a name. */
export const bookingInitials = (name: string): string => {
    const words = name.trim().split(/\s+/)
    return `${words.at(0)?.charAt(0) ?? ""}${words.length > 1 ? (words.at(-1)?.charAt(0) ?? "") : ""}`.toUpperCase()
}

/** The day at the property as `YYYY-MM-DD`, or an empty text before the moment is read. */
export const bookingDayOf = (moment: string | undefined): string =>
    moment === undefined ? "" : new Date(Date.parse(moment) + PROPERTY_AHEAD_MS).toISOString().slice(0, 10)
