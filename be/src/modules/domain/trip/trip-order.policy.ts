import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { tripError, tripReceived } from "./trip-answer.policy"
import { tripBody } from "./trip-body.policy"
import { tripRoute } from "./trip-route.policy"
import type { TripBooking, TripState } from "./trip.contracts"
import { tripAuditsSchema, tripReportsSchema, type TripAudit, type TripReport } from "./trip.schema"

const AUDITS_PER_CALL = 5
const REQUEST_HEX = 6

const bookingOf = (context: SimulationContext<TripState>, id: number | string): TripBooking | undefined =>
    context.state.bookings.find((each) => each.tripReservationId === String(id))

const report = (context: SimulationContext<TripState>, sent: TripReport) => {
    const { tripReservationId, reservationStatus, requestType } = sent
    const booking = bookingOf(context, tripReservationId)
    const item = { tripReservationId: Number(tripReservationId) }
    if (!booking) return { ...item, reservationStatus, code: "CB1005", message: "Unknown booking" }
    if (reservationStatus === "Cancelled" && requestType !== 2)
        return { ...item, reservationStatus, code: "CB1005", message: "requestType must be 2 for a cancel" }
    booking.status = reservationStatus
    if (requestType === 2) booking.cancelAsked = false
    booking.supplierReservationId = sent.supplierReservationId ?? booking.supplierReservationId
    booking.hotelConfirmationNo = sent.hotelConfirmationNo ?? booking.hotelConfirmationNo
    return { ...item, reservationStatus }
}

const reports = (request: SimulationRequest, context: SimulationContext<TripState>): SimulationResponse => {
    const read = tripBody(request, tripReportsSchema)
    if ("refusal" in read) return read.refusal
    return tripReceived({ reservations: read.body.reservations.map((each) => report(context, each)) })
}

/** Why a check-in report is not accepted; empty when it is. */
const auditFault = (booking: TripBooking | undefined, sent: TripAudit): string => {
    if (!booking) return "Unknown booking"
    const { checkIn, checkOut } = booking.stay
    if (sent.estimatedArrivalDate !== checkIn || sent.estimatedDepartureDate !== checkOut)
        return "The estimated dates must be the booked ones"
    // every simulated booking is prepaid, which reports only in house and checked out
    if (sent.auditType !== "I" && sent.auditType !== "O") return "A prepaid booking reports only I or O"
    return sent.roomNo && sent.realArrivalTime ? "" : "roomNo and realArrivalTime are required"
}

const audit = (context: SimulationContext<TripState>, sent: TripAudit) => {
    const booking = bookingOf(context, sent.tripReservationId)
    const fault = auditFault(booking, sent)
    if (booking && fault === "") booking.audit = sent.auditType
    return {
        tripReservationId: Number(sent.tripReservationId),
        hotelConfirmationNo: sent.hotelConfirmationNo,
        auditType: sent.auditType,
        roomNo: sent.roomNo ?? "",
        auditStatus: fault === "" ? "Success" : "Failed",
        code: fault === "" ? "0" : "CB1005",
        message: fault === "" ? "Success" : fault,
    }
}

const audits = (request: SimulationRequest, context: SimulationContext<TripState>): SimulationResponse => {
    const read = tripBody(request, tripAuditsSchema)
    if ("refusal" in read) return read.refusal
    const { bookingAuditInfos } = read.body
    if (bookingAuditInfos.length > AUDITS_PER_CALL) return tripError("CB1008", "At most 5 records in one call")
    return tripReceived({
        requestId: `sim-req-${context.randomHex(REQUEST_HEX)}`,
        bookingAuditResults: bookingAuditInfos.map((each) => audit(context, each)),
    })
}

/** The two order calls of the partner. */
export const TRIP_ORDER_ROUTES: ReadonlyArray<SimulationRoute<TripState>> = [
    tripRoute("/order/v2/json/reservationInfoNotify", reports),
    tripRoute("/order/v2/json/bookingAuditNotify", audits),
]
