import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { ExpediaNode, ExpediaReconciliation } from "./expedia-api.contracts"
import type { ExpediaReservation, ExpediaState } from "./expedia.contracts"
import { dayAfter, EXPEDIA_FIRST, nightsOf } from "./expedia-reservation.policy"

/** The share of the price Expedia keeps, and the share of tax, both invented. */
const COMMISSION = 0.15
const TAX = 0.1
const TOKEN_LIFE_MS = 3_600_000
const WINDOW_HOURS = 24

const money = (amount: number, currencyCode: string) => ({ amount: amount.toFixed(2), currencyCode })

const line = (type: string, amount: number, currency: string) => ({
    type,
    description: null,
    percent: null,
    amount: money(amount, currency),
})

const amountsOf = (reservation: ExpediaReservation) => {
    const { nightly, currency, checkInDate, businessModel } = reservation
    const nights = nightsOf(reservation)
    const base = nightly * nights
    const tax = base * TAX
    const collected =
        businessModel === "EXPEDIA_COLLECT"
            ? [
                  line("COMMISSION_TOTAL", base * COMMISSION, currency),
                  line("PAYOUT", base * (1 - COMMISSION) + tax, currency),
              ]
            : [line("GUEST_PAYMENT", base + tax, currency)]
    return {
        summary: [line("BASE", base, currency), line("TAX", tax, currency), ...collected],
        nightlyPayments: {
            cancellationAmounts: [],
            perStayAmounts: [],
            dailyAmounts: Array.from({ length: nights }, (_, night) => ({
                ...line("BASE", nightly, currency),
                date: dayAfter(checkInDate, night),
            })),
        },
    }
}

const paymentOf = (context: SimulationContext<ExpediaState>, reservation: ExpediaReservation) => {
    const isGuestCard = reservation.businessModel === "HOTEL_COLLECT"
    return {
        installments: [],
        instructions: isGuestCard
            ? "Hotel collects payment from the traveler"
            : "Expedia collects payment; charge the Expedia virtual card",
        status: isGuestCard ? "UNPAID" : "PAID",
        instrument: {
            type: isGuestCard ? "GUEST_CREDIT_CARD" : "EXPEDIA_VIRTUAL_CARD",
            token: {
                value: `SIM-PAYMENT-TOKEN-${reservation.id}`,
                expirationDateTime: new Date(context.now().getTime() + TOKEN_LIFE_MS).toISOString(),
            },
            paymentInstrumentDetails: isGuestCard
                ? {
                      __typename: "GuestCreditCardDetails",
                      status: reservation.isCardInvalid ? "INVALID" : "VALID",
                  }
                : null,
        },
    }
}

/** Which changes after check-in the reservation may still take, with why it may not take the others. */
export const reconciliationOf = (
    context: SimulationContext<ExpediaState>,
    reservation: ExpediaReservation,
): ExpediaReconciliation => {
    const today = context.now().toISOString().slice(0, 10)
    const reasons: Record<string, string | null> = {
        NO_SHOW: reservation.checkedInAt ? "The guest has checked in." : null,
        MODIFY_DATES_AMOUNTS: null,
        REFUND: reservation.businessModel === "EXPEDIA_COLLECT" ? null : "Only Expedia Collect is refunded.",
    }
    let closed: string | null = null
    if (reservation.status === "CANCELLED") closed = "The reservation is cancelled."
    else if (reservation.checkInDate >= today) closed = "Reconciliation opens after the check-in date."
    else if (reservation.reconciliation !== null) closed = "The reservation is already reconciled."
    return {
        validScenarios: Object.keys(reasons).filter((scenario) => (closed ?? reasons[scenario]) === null),
        invalidScenarios: Object.entries(reasons).flatMap(([scenario, reason]) => {
            const why = closed ?? reason
            return why === null ? [] : [{ scenario, reason: why }]
        }),
    }
}

const statusOf = (context: SimulationContext<ExpediaState>, reservation: ExpediaReservation): string => {
    if (reservation.status === "CANCELLED") return "CANCELLED"
    return reservation.checkOutDate < context.now().toISOString().slice(0, 10) ? "COMPLETE" : "BOOKED"
}

const guestOf = (reservation: ExpediaReservation) => ({
    firstName: reservation.firstName,
    lastName: reservation.lastName,
    companyName: null,
    emailAddress: reservation.email,
    loyaltyTier: null,
    phoneNumbers: [
        {
            countryCode: reservation.phone.slice(0, 2),
            areaCode: reservation.phone.slice(2, 4),
            number: reservation.phone.slice(4),
            fullPhoneNumber: `+${reservation.phone}`,
        },
    ],
    guestAttendance: {
        actor: reservation.checkedInAt ? "SUPPLIER" : null,
        checkInConfirmationDateTimeUtc: reservation.checkedInAt,
        confirmedCheckIn: reservation.checkedInAt !== null,
    },
})

const policyOf = () => ({
    tiers: [
        { nights: 0, cutoff: WINDOW_HOURS },
        { nights: 1, cutoff: 0 },
    ].map(({ nights, cutoff }) => ({
        cancellationWindow: { temporalUnit: "HOUR", cutoff },
        penaltyRule: {
            type: "NUMBER_OF_NIGHTS",
            numberOfNights: nights,
            percentage: null,
            costFlatAmount: null,
            priceAmount: null,
        },
    })),
})

/** The `Reservation` object of the schema, as it stands now. */
export const reservationView = (
    context: SimulationContext<ExpediaState>,
    reservation: ExpediaReservation,
): ExpediaNode => {
    const { id, confirmationCode, adultCount } = reservation
    const unit = String(EXPEDIA_FIRST.unit)
    const rate = String(EXPEDIA_FIRST.rate)
    const supplier = confirmationCode ?? id
    return {
        id,
        propertyId: context.state.propertyId,
        reservationIds: [
            { id, idSource: "EXPEDIA" },
            { id: supplier, idSource: "SUPPLIER" },
        ],
        alternativeIds: { itineraryReference: `76${id}`, supplierId: supplier },
        rateIds: [{ id: rate, idSource: "EXPEDIA" }],
        unitIds: [{ id: unit, idSource: "EXPEDIA" }],
        status: statusOf(context, reservation),
        businessModel: reservation.businessModel,
        supplierOperatingModel: reservation.businessModel === "EXPEDIA_COLLECT" ? "MERCHANT" : "AGENCY",
        checkInDate: reservation.checkInDate,
        checkOutDate: reservation.checkOutDate,
        creationDateTime: reservation.createdAt,
        lastUpdatedDateTime: reservation.updatedAt,
        adultCount,
        childCount: 0,
        childAges: [],
        totalGuestCount: adultCount,
        primaryGuest: guestOf(reservation),
        amounts: amountsOf(reservation),
        payment: paymentOf(context, reservation),
        cancellationPolicy: policyOf(),
        reconciliationEligibility: reconciliationOf(context, reservation),
        isReconciled: reservation.reconciliation !== null,
        reconciliationType: reservation.reconciliation,
        messageThreadId: context.state.threads.find((thread) => thread.reservationId === id)?.id ?? null,
        source: "Expedia",
        smokingType: "NON_SMOKING",
        specialRequest: reservation.specialRequest,
        accessibilityText: null,
        affiliateSource: null,
        bedTypes: null,
        multiRoomText: null,
    }
}
