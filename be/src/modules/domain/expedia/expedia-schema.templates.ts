/** The reservation part of the Lodging Supply GraphQL schema, limited to what the simulator answers. */
export const EXPEDIA_RESERVATION_SDL: string = `
enum IdSource { EXPEDIA SUPPLIER VRBO }
enum ReservationIdSource { EXPEDIA VRBO SUPPLIER }
enum ReservationStatus { BOOKED CANCELLED COMPLETE CREATED DECLINED IN_PROGRESS INVALID RESERVED }
enum BusinessModel { EXPEDIA_COLLECT HOTEL_COLLECT }
enum SupplierOperatingModel { MERCHANT AGENCY }
enum SupplierConfirmationStatus { CONFIRMED NOT_CONFIRMED }
enum PaymentInstrumentType { AFFILIATE_VIRTUAL_CARD GUEST_CREDIT_CARD EXPEDIA_VIRTUAL_CARD BANK_TRANSFER CASH NONE }
enum ReservationPaymentStatus { UNPAID PARTIAL_PAID OVERPAID PAID EXTERNAL_SOR }
enum GuestCreditCardStatus { VALID PENDING INVALID }
enum CheckInInitiator { SUPPLIER TRAVELER }
enum CancellationWindowTemporalUnit { DAY HOUR WEEK }
enum CancellationPenaltyRuleType { FLAT_AMOUNT NUMBER_OF_NIGHTS PERCENTAGE }
scalar DateTime
scalar ZoneDateTime
scalar LocalDate
scalar Decimal
scalar CurrencyCode
scalar EmailAddress
type IdNode { id: ID idSource: IdSource! }
input IdNodeInput { id: ID! idSource: ReservationIdSource! }
type Money { amount: Decimal! currencyCode: CurrencyCode! }
type PageInfo { endCursor: String hasNextPage: Boolean! }
type GuestContactPhoneNumber { areaCode: String! countryCode: String! fullPhoneNumber: String! number: String! }
type GuestAttendance { actor: CheckInInitiator checkInConfirmationDateTimeUtc: DateTime confirmedCheckIn: Boolean! }
type Guest {
  companyName: String emailAddress: EmailAddress firstName: String! guestAttendance: GuestAttendance!
  lastName: String! loyaltyTier: String phoneNumbers: [GuestContactPhoneNumber!]
}
type ReservationPerStayAmount { amount: Money! description: String percent: Float type: String! }
type ReservationDailyAmount { amount: Money! date: LocalDate! description: String percent: Float type: String! }
type ReservationNightlyPayments {
  cancellationAmounts: [ReservationPerStayAmount!]! dailyAmounts: [ReservationDailyAmount!]!
  perStayAmounts: [ReservationPerStayAmount!]!
}
type ReservationAmounts { nightlyPayments: ReservationNightlyPayments! summary: [ReservationPerStayAmount!]! }
type PaymentToken { expirationDateTime: String value: String }
type GuestCreditCardDetails { status: GuestCreditCardStatus! }
union PaymentInstrumentDetails = GuestCreditCardDetails
type PaymentInstrument { paymentInstrumentDetails: PaymentInstrumentDetails token: PaymentToken! type: PaymentInstrumentType! }
type Installment { amount: Money! dueDate: LocalDate! id: ID }
type Payment { installments: [Installment!]! instructions: String! instrument: PaymentInstrument status: ReservationPaymentStatus }
type ReservationAlternativeIds { itineraryReference: String supplierId: ID! }
type ReconEligibility { invalidScenarios: [InvalidScenario!] validScenarios: [String!] }
type InvalidScenario { reason: String! scenario: String! }
type CancellationPolicyCancellationWindow { cutoff: Int! temporalUnit: CancellationWindowTemporalUnit! }
type ReservationCancellationPenaltyRule {
  costFlatAmount: Money numberOfNights: Int percentage: Float priceAmount: Money type: CancellationPenaltyRuleType!
}
type ReservationCancellationPolicyTier {
  cancellationWindow: CancellationPolicyCancellationWindow! penaltyRule: ReservationCancellationPenaltyRule!
}
type ReservationCancellationPolicy { tiers: [ReservationCancellationPolicyTier!] }
type Reservation {
  accessibilityText: [String!] adultCount: Int! affiliateSource: String alternativeIds: ReservationAlternativeIds!
  amounts: ReservationAmounts bedTypes: String businessModel: BusinessModel! cancellationPolicy: ReservationCancellationPolicy
  checkInDate: LocalDate! checkOutDate: LocalDate! childAges: [Int] childCount: Int! creationDateTime: String! id: ID!
  isReconciled: Boolean lastUpdatedDateTime: String! messageThreadId: ID multiRoomText: String payment: Payment!
  primaryGuest: Guest! propertyId: ID! rateIds: [IdNode!]! reconciliationEligibility: ReconEligibility
  reconciliationType: String reservationIds: [IdNode!]! smokingType: String! source: String! specialRequest: String
  status: ReservationStatus! supplierOperatingModel: SupplierOperatingModel totalGuestCount: Int! unitIds: [IdNode!]!
}
input CheckInDateFilter { from: LocalDate! to: LocalDate }
input CheckOutDateFilter { from: LocalDate! to: LocalDate! }
input LastUpdatedDateTimeFilter { from: ZoneDateTime! to: ZoneDateTime! }
input ReservationAlternativeIdFilterInput { itineraryReference: String! }
input ReservationFilterInput {
  alternativeIds: [ReservationAlternativeIdFilterInput!] checkInDate: CheckInDateFilter checkOutDate: CheckOutDateFilter
  lastUpdatedDateTime: LastUpdatedDateTimeFilter reservationIds: [IdNodeInput!] status: [ReservationStatus]
  supplierConfirmationStatus: SupplierConfirmationStatus
}
type ReservationEdge { cursor: String! node: Reservation! }
type ReservationsConnection { edges: [ReservationEdge]! pageInfo: PageInfo totalCount: Int }

enum ReservationPreStayCancellationReason { GUEST_REQUESTED_CANCEL INVALID_PAYMENT_METHOD }
enum ReservationCancellationReason { GUEST_REQUESTED_CANCEL NO_SHOW EXTENUATING_CIRCUMSTANCE NATURAL_DISASTER }
enum ReservationChangeReason { GUEST_REQUESTED_CHANGE EXTENUATING_CIRCUMSTANCE NATURAL_DISASTER QUALITY_ISSUE }
enum ReservationRefundReason {
  GUEST_SATISFACTION_REFUND ACCESSIBILITY_ISSUE AMENITY_ISSUE ROOM_TYPE_ISSUE SPECIAL_REQUEST_NOT_MET SERVICE_ISSUE
  LOYALTY_PERK_NOT_FULFILLED
}
enum MarkGuestCreditCardAsInvalidReason {
  INCORRECT_VERIFICATION_NUMBER NAME_MISMATCH INSUFFICIENT_FUNDS EXPIRY_DATE_ISSUE INVALID_NUMBER DECLINED_BY_ISSUER
  INVALID_ACCOUNT CARD_NETWORK_ISSUE OTHER
}
enum ReservationCancellationWaiverDecision { APPROVE DENY }
enum ReservationCancellationWaiverResolutionStatus { RESOLVED }
enum RateTimeUnit { PER_DAY PER_WEEK PER_STAY }
enum ReconciliationFeeType { RECONCILED_AMOUNT }
input MoneyInput { amount: Decimal! currencyCode: CurrencyCode! }
input SupplierRateItemInput { amount: Float! feeType: ReconciliationFeeType! }
input SupplierRateInput { fromDate: LocalDate! rateItems: [SupplierRateItemInput!]! rateTimeUnit: RateTimeUnit! toDate: LocalDate! }
input SupplierAmountInput { currencyCode: String! rates: [SupplierRateInput!]! }
input ConfirmReservationNotificationInput {
  actionType: String! clientMutationId: String confirmationCode: String! confirmationToken: String! propertyId: ID!
  reservationId: ID!
}
input CancelReservationInput { clientMutationId: String propertyId: ID! reason: ReservationPreStayCancellationReason! reservationId: ID! }
input CancelReservationReconciliationInput {
  clientMutationId: String currencyCode: String penaltyAmount: Float propertyId: ID! reason: ReservationCancellationReason!
  reservationId: ID!
}
input ChangeReservationReconciliationInput {
  checkInDate: LocalDate! checkOutDate: LocalDate! clientMutationId: String propertyId: ID! reason: ReservationChangeReason
  reservationId: ID! supplierAmount: SupplierAmountInput
}
input RefundReservationInput {
  clientMutationId: String propertyId: ID! reason: ReservationRefundReason! refund: MoneyInput! reservationId: ID!
}
input MarkTravelerAsCheckedInInput { clientMutationId: String propertyId: ID! reservationId: ID! }
input MarkGuestCreditCardAsInvalidInput {
  clientMutationId: String propertyId: ID! reason: MarkGuestCreditCardAsInvalidReason! reservationId: ID!
}
input ResolveTravelerCancellationWaiverRequestInput {
  clientMutationId: String decision: ReservationCancellationWaiverDecision! propertyId: ID! reservationId: ID!
  waiverRequestToken: String!
}
input ReplayUndeliveredNotificationsInput { clientMutationId: String creationDateTime: DateTimeRangeFilterInput eventType: String! }
type ConfirmReservationNotificationPayload { clientMutationId: String reservation: Reservation }
type CancelReservationPayload { clientMutationId: String reservation: Reservation }
type CancelReservationReconciliationPayload { clientMutationId: String reservation: Reservation }
type ChangeReservationReconciliationPayload { clientMutationId: String reservation: Reservation }
type RefundReservationPayload { clientMutationId: String reservation: Reservation }
type MarkTravelerAsCheckedInPayload { clientMutationId: String reservationId: ID }
type MarkGuestCreditCardAsInvalidPayload { clientMutationId: String reservationId: ID }
type ResolveTravelerCancellationWaiverRequestPayload {
  clientMutationId: String decision: ReservationCancellationWaiverDecision! reservationId: ID!
  status: ReservationCancellationWaiverResolutionStatus!
}
type ReplayUndeliveredNotificationsPayload { clientMutationId: String replayedCount: Int! replayId: ID! }
`
