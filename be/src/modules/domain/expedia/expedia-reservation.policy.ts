import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { ExpediaActionType, ExpediaReservation, ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import type { ExpediaBookBody } from "./expedia.schema"
import { expediaRefused } from "./expedia-input.policy"
import { EXPEDIA_EVENTS, notify } from "./expedia-webhook.policy"

const DAY_MS = 86_400_000
const WEEK = 7
const NIGHTLY = 90

/** The first ids of the sequences; the sample holds these numbers. */
export const EXPEDIA_FIRST = {
    reservation: 2_187_114_000,
    booked: 2_187_114_100,
    unit: 314_136_125,
    rate: 382_437_233,
} as const

/** The day `count` days after `from`, as `YYYY-MM-DD`. */
export const dayAfter = (from: Date | string, count: number): string =>
    new Date(new Date(from).getTime() + count * DAY_MS).toISOString().slice(0, 10)

/** The nights of a stay. */
export const nightsOf = (stay: Pick<ExpediaReservation, "checkInDate" | "checkOutDate">): number =>
    Math.round((Date.parse(stay.checkOutDate) - Date.parse(stay.checkInDate)) / DAY_MS)

/** A UUID made of thirty-two random hex characters. */
export const uuidFrom = (context: SimulationContext<ExpediaState>): string => {
    const hex = context.randomHex(32)
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`
}

/** The reservation of this id, refused when there is none. */
export const reservationOf = (context: SimulationContext<ExpediaState>, id: string): ExpediaReservation => {
    const found = context.state.reservations.find((candidate) => candidate.id === id)
    if (!found) throw expediaRefused(`There is no reservation ${id}.`, ExpediaErrorCode.Missing)
    return found
}

/** Refuses an act on a cancelled reservation. */
export const living = (reservation: ExpediaReservation): ExpediaReservation => {
    if (reservation.status === "CANCELLED")
        throw expediaRefused("The reservation is already cancelled.", ExpediaErrorCode.NotAllowed)
    return reservation
}

/** Gives the reservation a new confirmation token and sends `ReservationNotificationEvent` for what happened to it. */
export const notifyReservation = (
    context: SimulationContext<ExpediaState>,
    reservation: ExpediaReservation,
    actionType: ExpediaActionType,
): SimulationDeliveryId => {
    reservation.actionType = actionType
    reservation.confirmationToken = Buffer.from(context.randomHex(24), "hex").toString("base64")
    reservation.confirmationCode = null
    reservation.updatedAt = context.now().toISOString()
    return notify(context, EXPEDIA_EVENTS.reservation, {
        property_id: context.state.propertyId,
        reservation_id: reservation.id,
        confirmation_token: reservation.confirmationToken,
        action_type: actionType,
        property_source: "EXPEDIA_GROUP",
    })
}

/** A new reservation of this property, put first in the list; it is not announced yet. */
export const bookStay = (context: SimulationContext<ExpediaState>, draft: ExpediaBookBody): ExpediaReservation => {
    const profile = context.profiles.find(({ id }) => id === draft.profileId)
    if (!profile) throw expediaRefused("There is no such profile.", ExpediaErrorCode.Missing)
    const now = context.now()
    const checkInDate = draft.arrival ?? dayAfter(now, WEEK)
    const parts = profile.name.split(" ")
    const reservation: ExpediaReservation = {
        id: String(context.nextNumber("reservation", EXPEDIA_FIRST.booked)),
        uuid: uuidFrom(context),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        status: "BOOKED",
        businessModel: draft.businessModel ?? "EXPEDIA_COLLECT",
        checkInDate,
        checkOutDate: dayAfter(checkInDate, draft.nights ?? 1),
        adultCount: draft.adults ?? 2,
        profileId: profile.id,
        firstName: parts.at(-1) ?? profile.name,
        lastName: parts.slice(0, -1).join(" ") || profile.name,
        email: profile.email,
        phone: profile.phone,
        nightly: NIGHTLY,
        currency: "USD",
        specialRequest: null,
        confirmationToken: "",
        actionType: "BOOKED",
        confirmationCode: null,
        checkedInAt: null,
        isCardInvalid: false,
        reconciliation: null,
        waiverToken: null,
    }
    context.state.reservations = [reservation, ...context.state.reservations]
    return reservation
}

/** Cancels on the property's or the traveler's side and announces it. */
export const cancelStay = (
    context: SimulationContext<ExpediaState>,
    reservation: ExpediaReservation,
): SimulationDeliveryId => {
    living(reservation).status = "CANCELLED"
    reservation.waiverToken = null
    return notifyReservation(context, reservation, "CANCELLED")
}
