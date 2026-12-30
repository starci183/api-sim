import { matchesSecret } from "@modules/platform/primitives"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type {
    ExpediaArgs,
    ExpediaChangeInput,
    ExpediaConfirmInput,
    ExpediaNode,
    ExpediaReasonInput,
    ExpediaRefundInput,
    ExpediaReplayInput,
    ExpediaRoots,
    ExpediaStayInput,
    ExpediaWaiverInput,
} from "./expedia-api.contracts"
import type { ExpediaReservation, ExpediaState } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { expediaRefused } from "./expedia-input.policy"
import { cancelStay, living, reservationOf } from "./expedia-reservation.policy"
import { reconciliationOf, reservationView } from "./expedia-view.policy"
import { EXPEDIA_EVENTS, notify, sendNotice } from "./expedia-webhook.policy"

type Context = SimulationContext<ExpediaState>

const DAY_MS = 86_400_000
const REPLAY_HOURS_MS = DAY_MS
const EXTRA_DAYS = 3

/** Refused when the property id is not this property's. */
const own = (context: Context, propertyId: string): void => {
    if (propertyId !== context.state.propertyId)
        throw expediaRefused("Supplier not found or not fully onboarded.", ExpediaErrorCode.Missing)
}

const named = (context: Context, input: ExpediaStayInput): ExpediaReservation => {
    own(context, input.propertyId)
    return reservationOf(context, input.reservationId)
}

const today = (context: Context): string => context.now().toISOString().slice(0, 10)

const answer = (context: Context, input: ExpediaStayInput, reservation: ExpediaReservation): ExpediaNode => ({
    clientMutationId: input.clientMutationId ?? null,
    reservation: reservationView(context, reservation),
})

const eligible = (context: Context, reservation: ExpediaReservation, scenario: string): void => {
    const { invalidScenarios } = reconciliationOf(context, reservation)
    const invalid = invalidScenarios.find((candidate) => candidate.scenario === scenario)
    if (invalid) throw expediaRefused(invalid.reason, ExpediaErrorCode.NotAllowed)
}

const confirm = (context: Context, input: ExpediaConfirmInput) => {
    const reservation = context.state.reservations.find(({ id }) => id === input.reservationId)
    const isMatch =
        input.propertyId === context.state.propertyId &&
        matchesSecret(input.confirmationToken, reservation?.confirmationToken ?? "") &&
        reservation?.actionType === input.actionType
    if (!reservation || !isMatch)
        throw expediaRefused(
            "One or more of the input parameters propertyId, reservationId, actionType, confirmationToken is invalid. Verify that the correct values are provided",
        )
    reservation.confirmationCode = input.confirmationCode
    return answer(context, input, reservation)
}

const cancel = (context: Context, input: ExpediaReasonInput) => {
    const reservation = living(named(context, input))
    if (today(context) > reservation.checkInDate)
        throw expediaRefused("The check-in date has passed.", ExpediaErrorCode.NotAllowed)
    if (input.reason === "INVALID_PAYMENT_METHOD" && reservation.businessModel !== "HOTEL_COLLECT")
        throw expediaRefused("Only Hotel Collect reservations have the guest's card.", ExpediaErrorCode.NotAllowed)
    cancelStay(context, reservation)
    return answer(context, input, reservation)
}

const reconcileCancel = (context: Context, input: ExpediaReasonInput) => {
    const reservation = named(context, input)
    eligible(context, reservation, input.reason === "NO_SHOW" ? "NO_SHOW" : "MODIFY_DATES_AMOUNTS")
    reservation.status = "CANCELLED"
    reservation.reconciliation = "CANCELLED"
    reservation.updatedAt = context.now().toISOString()
    return answer(context, input, reservation)
}

const reconcileChange = (context: Context, input: ExpediaChangeInput) => {
    const reservation = named(context, input)
    eligible(context, reservation, "MODIFY_DATES_AMOUNTS")
    const earliest = Date.parse(reservation.checkInDate) - EXTRA_DAYS * DAY_MS
    const latest = Date.parse(reservation.checkOutDate) + EXTRA_DAYS * DAY_MS
    const from = Date.parse(input.checkInDate)
    const to = Date.parse(input.checkOutDate)
    const isWithin = from < to && from >= earliest && to <= latest
    if (!isWithin) throw expediaRefused("The new dates are more than three days away from the booked stay.")
    reservation.checkInDate = input.checkInDate
    reservation.checkOutDate = input.checkOutDate
    reservation.reconciliation = "CHANGED"
    reservation.updatedAt = context.now().toISOString()
    return answer(context, input, reservation)
}

const refund = (context: Context, input: ExpediaRefundInput) => {
    const reservation = named(context, input)
    eligible(context, reservation, "REFUND")
    const amount = Number(input.refund.amount)
    if (Number.isNaN(amount) || amount <= 0) throw expediaRefused("The refund amount must be positive.")
    reservation.reconciliation = "REFUNDED"
    reservation.updatedAt = context.now().toISOString()
    return answer(context, input, reservation)
}

const checkIn = (context: Context, input: ExpediaStayInput) => {
    const reservation = living(named(context, input))
    if (today(context) < reservation.checkInDate)
        throw expediaRefused("The check-in date has not come.", ExpediaErrorCode.NotAllowed)
    reservation.checkedInAt = context.now().toISOString()
    return { clientMutationId: input.clientMutationId ?? null, reservationId: reservation.id }
}

const invalidCard = (context: Context, input: ExpediaStayInput) => {
    const reservation = living(named(context, input))
    if (reservation.businessModel !== "HOTEL_COLLECT")
        throw expediaRefused("Only Hotel Collect reservations have the guest's card.", ExpediaErrorCode.NotAllowed)
    if (reservation.isCardInvalid)
        throw expediaRefused("Recapture has already been requested for this reservation", ExpediaErrorCode.NotAllowed)
    reservation.isCardInvalid = true
    return { clientMutationId: input.clientMutationId ?? null, reservationId: reservation.id }
}

const waiver = (context: Context, input: ExpediaWaiverInput) => {
    const reservation = living(named(context, input))
    if (!matchesSecret(input.waiverRequestToken, reservation.waiverToken ?? ""))
        throw expediaRefused("The waiverRequestToken is invalid for this reservation.")
    if (today(context) > reservation.checkInDate)
        throw expediaRefused("The check-in date has passed.", ExpediaErrorCode.NotAllowed)
    reservation.waiverToken = null
    notify(context, EXPEDIA_EVENTS.waiverResolved, {
        property_id: context.state.propertyId,
        reservation_id: reservation.id,
    })
    if (input.decision === "APPROVE") cancelStay(context, reservation)
    return {
        clientMutationId: input.clientMutationId ?? null,
        decision: input.decision,
        reservationId: reservation.id,
        status: "RESOLVED",
    }
}

const replay = (context: Context, input: ExpediaReplayInput) => {
    const floor = context.now().getTime() - REPLAY_HOURS_MS
    const window = input.creationDateTime
    if (window && Date.parse(window.from) < floor)
        throw expediaRefused("Only notifications within the last 24 hours can be resent.")
    const matching = context.state.undelivered.filter((notice) => {
        const at = Date.parse(notice.createdAt)
        const isInWindow = !window || (at >= Date.parse(window.from) && at <= Date.parse(window.to))
        return notice.eventType === input.eventType && at >= floor && isInWindow
    })
    context.state.undelivered = context.state.undelivered.filter((notice) => !matching.includes(notice))
    for (const notice of matching) sendNotice(context, notice)
    return {
        clientMutationId: input.clientMutationId ?? null,
        replayedCount: matching.length,
        replayId: context.randomHex(32),
    }
}

/** The reservation mutations of the schema, over one shop's data. */
export const reservationMutations = (context: Context): ExpediaRoots => ({
    confirmReservationNotification: ({ input }: ExpediaArgs<ExpediaConfirmInput>) => confirm(context, input),
    cancelReservation: ({ input }: ExpediaArgs<ExpediaReasonInput>) => cancel(context, input),
    cancelReservationReconciliation: ({ input }: ExpediaArgs<ExpediaReasonInput>) => reconcileCancel(context, input),
    changeReservationReconciliation: ({ input }: ExpediaArgs<ExpediaChangeInput>) => reconcileChange(context, input),
    refundReservation: ({ input }: ExpediaArgs<ExpediaRefundInput>) => refund(context, input),
    markTravelerAsCheckedIn: ({ input }: ExpediaArgs<ExpediaStayInput>) => checkIn(context, input),
    markGuestCreditCardAsInvalid: ({ input }: ExpediaArgs<ExpediaStayInput>) => invalidCard(context, input),
    resolveTravelerCancellationWaiverRequest: ({ input }: ExpediaArgs<ExpediaWaiverInput>) => waiver(context, input),
    replayUndeliveredNotifications: ({ input }: ExpediaArgs<ExpediaReplayInput>) => replay(context, input),
})
