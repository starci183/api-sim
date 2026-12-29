import type { BookingStateData, DeskData, DeskWords } from "@/modules/types"

/** The words of the app as the reader made them; empty before the records stand. */
export const bookingSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "booking" ? desk.state.say : () => "")

/** The property's records, or null before they stand. */
export const bookingData = (desk: DeskData): BookingStateData | null =>
    desk.state?.vendor === "booking" ? desk.state.data : null
