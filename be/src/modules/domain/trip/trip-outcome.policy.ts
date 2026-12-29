import { isRecord } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { TripBooking, TripState } from "./trip.contracts"

type Heard = NonNullable<SimulationVendor<TripState>["webhookTried"]>

/** A text field of a record, or an empty string. */
const textOf = (record: unknown, key: string): string => {
    const value: unknown = isRecord(record) ? record[key] : undefined
    return typeof value === "string" ? value : ""
}

const jsonValue = (body: string): unknown => {
    try {
        const value: unknown = JSON.parse(body)
        return value
    } catch (error) {
        return error
    }
}

/** What the answer to a new booking means; an unknown word leaves the booking pending. */
const booked = (booking: TripBooking, status: string): void => {
    if (status === "Reserved") booking.status = "Reserved"
    if (status === "Failed" || status === "HoldFailed") booking.status = "Failed"
    if (status === "HoldSuccess") booking.status = "OnHold"
}

/** What the answer to a cancel means; `Pending` and an unknown word leave the request with the hotel. */
const cancelled = (booking: TripBooking, status: string): void => {
    if (status === "Cancelled") booking.status = "Cancelled"
    if (status === "Cancelled" || status === "Failed" || status === "Rejected") booking.cancelAsked = false
}

/**
 * Reads the answer of the app to a booking, a change or a cancel: where the booking stands and the hotel's own numbers. A
 * cancel the hotel did not take leaves the booking reserved.
 */
export const tripHeard: Heard = ({ event, verdict, receipt }, context) => {
    if (!verdict.ok || receipt === null) return
    const booking = context.state.bookings.find(
        (each) => each.tripReservationId === textOf(event.payload, "tripReservationId"),
    )
    if (!booking) return
    const answer = jsonValue(receipt.body)
    const status = textOf(answer, "status")
    if (event.type === "bookingCreateRQ") booked(booking, status)
    if (event.type === "bookingCancelRQ") cancelled(booking, status)
    booking.supplierReservationId = textOf(answer, "supplierReservationId") || booking.supplierReservationId
    booking.hotelConfirmationNo = textOf(answer, "hotelConfirmationNo") || booking.hotelConfirmationNo
}
