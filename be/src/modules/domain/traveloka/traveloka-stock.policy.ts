import { lodgingNights } from "@modules/domain/lodging"
import type { TravelokaAriRow, TravelokaState, TravelokaStay } from "./traveloka.contracts"

/** The rows the hotel pushed that bear on one night of a stay: the room's and the rate plan's. */
const rowsOf = (state: TravelokaState, stay: TravelokaStay, date: string): Array<TravelokaAriRow> =>
    state.ari.filter(
        (row) =>
            row.roomTypeCode === stay.roomTypeCode &&
            row.date === date &&
            (row.ratePlanCode === "" || row.ratePlanCode === stay.ratePlanCode),
    )

/** Why Traveloka does not sell the stay, from what the hotel pushed; empty when it does. */
export const travelokaSoldOut = (state: TravelokaState, stay: TravelokaStay): string => {
    for (const date of lodgingNights(stay.checkIn, stay.checkOut)) {
        const rows = rowsOf(state, stay, date)
        if (rows.some((row) => row.closed)) return `The hotel closed ${date}.`
        if (rows.some((row) => row.bookingLimit !== null && row.bookingLimit < stay.rooms))
            return `No rooms are left on ${date}.`
    }
    if (rowsOf(state, stay, stay.checkIn).some((row) => row.closedToArrival))
        return `The hotel takes no arrival on ${stay.checkIn}.`
    if (rowsOf(state, stay, stay.checkOut).some((row) => row.closedToDeparture))
        return `The hotel takes no departure on ${stay.checkOut}.`
    return ""
}
