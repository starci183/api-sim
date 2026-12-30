/** The messaging, review and notification parts of the schema, with the root types that join every part. */
export const EXPEDIA_TALK_SDL: string = `
enum SortOrder { ASC DESC }
enum RangeOperator { INCLUSIVE EXCLUSIVE }
scalar Url
scalar Locale
scalar LocalDateTime
scalar JSON
input DateTimeRangeFilterInput { from: DateTime! operator: RangeOperator to: DateTime! }

enum MessageThreadParticipantRole { TRAVELER SUPPLIER }
enum MessageReviewStatus { IN_REVIEW ACCEPTED BLOCKED }
enum MessageThreadMessagesSortField { CREATION_DATE_TIME_UTC }
enum PropertyMessageThreadsSortField { CREATION_DATE_TIME_UTC }
input MessageThreadMessagesOrderByInput { field: MessageThreadMessagesSortField order: SortOrder }
input PropertyMessageThreadsOrderByInput { field: PropertyMessageThreadsSortField order: SortOrder }
input PropertyMessagesFiltersInput { creationDateTime: DateTimeRangeFilterInput! }
input PropertyMessageThreadsFiltersInput { creationDateTime: DateTimeRangeFilterInput! }
type MessageThreadLocalizedString { value: String! }
type MessageThreadAttachment { id: ID! name: String! uploadDateTimeUtc: DateTime! url: Url! }
type MessageThreadMessage {
  attachments: [MessageThreadAttachment!]! body: MessageThreadLocalizedString creationDateTimeUtc: DateTime
  fromRole: MessageThreadParticipantRole id: ID! messageThread: MessageThread! reviewStatus: MessageReviewStatus type: String
}
type MessageThreadMessagesResponse { cursor: String elements: [MessageThreadMessage!]! totalCount: Int! }
type MessageThreadTraveler { firstName: String lastName: String }
type MessageThreadReservationSummary {
  adultCount: Int! alternativeIds: ReservationAlternativeIds! checkInDate: LocalDate! checkOutDate: LocalDate!
  childCount: Int! id: ID! petCount: Int!
}
type MessageThread {
  creationDateTimeUtc: DateTime id: ID!
  messages(limit: Int = 10, cursor: String, orderBy: MessageThreadMessagesOrderByInput): MessageThreadMessagesResponse!
  primaryTraveler: MessageThreadTraveler property: Property! reservationSummary: MessageThreadReservationSummary
}
type MessageThreadsResponse { cursor: String elements: [MessageThread!]! totalCount: Int! }
input SendMessageInput { attachmentIds: [ID!] body: String clientMutationId: String messageThreadId: ID! }
type SendMessagePayload { clientMutationId: String messageId: ID! }

enum ReviewBrand { EXPEDIA HOTELS TRAVELOCITY ORBITZ CHEAP_TICKETS WOTIF EBOOKERS MR_JET LASTMINUTE VRBO HOTWIRE OTHER }
type LocalizedString { locale: Locale! value: String! }
input InputLocalizedString { locale: String! value: String! }
type Rating { category: String! value: String! }
type OwnerResponse { body: LocalizedString! createdDateTime: String! lastUpdatedDateTime: String! status: String! }
type ReviewGuest { firstName: String! lastName: String! }
type ReviewReservation {
  checkInDate: LocalDate checkOutDate: LocalDate primaryGuest: ReviewGuest reservationIds: [IdNode!]! status: String
}
type Review {
  body: LocalizedString! brandNameV2: ReviewBrand createdDateTime: String! id: ID! isEligibleForResponse: Boolean
  lastUpdatedDateTime: String! propertyId: [IdNode] reservation: ReviewReservation response: OwnerResponse source: String
  starRatings: [Rating]! status: String! title: LocalizedString
}
input DateInput { from: LocalDate! to: LocalDate! }
input ReviewReservationIdNodeInput { id: ID! idSource: IdSource! }
input ReviewReservationFilterInput { reservationIds: [ReviewReservationIdNodeInput!] }
input ReviewFilter {
  brandNames: [ReviewBrand!] createdDate: DateInput hasOwnerResponse: Boolean reservation: ReviewReservationFilterInput
  reviewId: String source: String updatedDate: DateInput
}
input ReviewsOrderBy { createdDateTime: SortOrder lastUpdatedDateTime: SortOrder }
type ReviewResponse { cursor: String reviews: [Review]! totalCount: Int! }
input AggregatedReviewsFiltersInput { brandNames: [ReviewBrand!]! }
type ReviewAggregatedScore { reviewsCount: Int! score: Float! }
type ReviewCategoryScore { category: String! value: ReviewAggregatedScore! }
type AggregatedReviewBrandScore { brandName: ReviewBrand! categoriesWithScore: [ReviewCategoryScore!]! totalReviewsCount: Int! }
type AggregatedReviewsResponse { brandsWithScores: [AggregatedReviewBrandScore!]! }
type UpdatedReviewResponse { body: LocalizedString! createdDateTime: String! status: String! }

type NotificationCallbackConfig {
  callbackUrl: Url! contactEmail: EmailAddress id: ID! requestTimeoutSeconds: Int secretExpirationDateTime: LocalDateTime!
}
type NotificationEventTypeSubscription { callbackConfig: NotificationCallbackConfig! eventType: String! }
type NotificationSubscription { eventTypeSubscriptions: [NotificationEventTypeSubscription!]! product: String! }
type NotificationProfile { callbackConfigs: [NotificationCallbackConfig!]! subscriptions: [NotificationSubscription!]! }
type NotificationEventType { description: String! name: String! }
type Notification { creationDateTime: DateTime! eventType: String! notificationId: String! payload: JSON! }
type NotificationError { code: String! message: String! }
type UndeliveredNotification { error: NotificationError notification: Notification! }
type UndeliveredNotificationsResponse { cursor: String elements: [UndeliveredNotification]! totalCount: Int! }
input UndeliveredNotificationsFiltersInput { creationDateTime: DateTimeRangeFilterInput eventType: String }
input CreateNotificationCallbackConfigInput {
  apiKey: String! callbackUrl: Url! contactEmail: EmailAddress! requestTimeoutSeconds: Int
}
input UpdateNotificationCallbackConfigInput {
  apiKey: String callbackConfigId: ID! callbackUrl: Url contactEmail: EmailAddress requestTimeoutSeconds: Int
}
input DeleteNotificationCallbackConfigInput { callbackConfigId: ID! }
input RefreshNotificationCallbackConfigSecretInput { callbackConfigId: ID! keepExistingSecretActive: Boolean! }
input SubscribeNotificationEventTypeInput { callbackConfigId: ID! eventType: String! }
input UnsubscribeNotificationEventTypeInput { eventType: String! }
input UpdateNotificationEventTypeSubscriptionInput { callbackConfigId: ID! eventType: String! }
input SendTestNotificationInput { eventType: String! payload: JSON! }
type CreateNotificationCallbackConfigPayload { callbackConfig: NotificationCallbackConfig! secret: String! }
type UpdateNotificationCallbackConfigPayload { callbackConfig: NotificationCallbackConfig! }
type DeleteNotificationCallbackConfigPayload { callbackConfigId: ID! }
type RefreshNotificationCallbackConfigSecretPayload {
  callbackConfigId: ID! previousSecretExpirationDateTime: LocalDateTime secret: String! secretExpirationDateTime: LocalDateTime!
}
type SubscribeNotificationEventTypePayload { callbackConfig: NotificationCallbackConfig! eventType: String! }
type UpdateNotificationEventTypeSubscriptionPayload { callbackConfig: NotificationCallbackConfig! eventType: String! }
type UnsubscribeNotificationEventTypePayload { eventType: String! }
enum TestNotificationOutcome { SUCCESS FAILURE }
type TestNotificationError { code: String! message: String! }
type SendTestNotificationPayload { error: TestNotificationError httpStatusCode: Int outcome: TestNotificationOutcome! }

type Property {
  id: ID! ids: [IdNode!]! name: String!
  reservations(filter: ReservationFilterInput, pageSize: Int!, after: String): ReservationsConnection!
  messageThreads(limit: Int = 10, cursor: String, filters: PropertyMessageThreadsFiltersInput!, orderBy: PropertyMessageThreadsOrderByInput): MessageThreadsResponse!
  messages(limit: Int = 10, cursor: String, filters: PropertyMessagesFiltersInput!): MessageThreadMessagesResponse
  reviews(pageSize: Int!, filter: ReviewFilter, orderBy: ReviewsOrderBy, after: String): ReviewResponse!
  aggregatedReviews(filters: AggregatedReviewsFiltersInput!): AggregatedReviewsResponse
}
type Query {
  property(id: String!, idSource: IdSource): Property
  reservation(id: ID!): Reservation
  message(id: ID!): MessageThreadMessage
  messageThread(id: ID!): MessageThread!
  notificationProfile: NotificationProfile
  notificationEventTypes: [NotificationEventType!]
  undeliveredNotifications(limit: Int, cursor: String, filters: UndeliveredNotificationsFiltersInput!): UndeliveredNotificationsResponse
}
type Mutation {
  confirmReservationNotification(input: ConfirmReservationNotificationInput!): ConfirmReservationNotificationPayload
  cancelReservation(input: CancelReservationInput!): CancelReservationPayload
  cancelReservationReconciliation(input: CancelReservationReconciliationInput!): CancelReservationReconciliationPayload
  changeReservationReconciliation(input: ChangeReservationReconciliationInput!): ChangeReservationReconciliationPayload
  refundReservation(input: RefundReservationInput!): RefundReservationPayload
  markTravelerAsCheckedIn(input: MarkTravelerAsCheckedInInput!): MarkTravelerAsCheckedInPayload!
  markGuestCreditCardAsInvalid(input: MarkGuestCreditCardAsInvalidInput!): MarkGuestCreditCardAsInvalidPayload!
  resolveTravelerCancellationWaiverRequest(input: ResolveTravelerCancellationWaiverRequestInput!): ResolveTravelerCancellationWaiverRequestPayload
  replayUndeliveredNotifications(input: ReplayUndeliveredNotificationsInput!): ReplayUndeliveredNotificationsPayload
  sendMessage(input: SendMessageInput!): SendMessagePayload
  setReviewResponse(propertyId: ID!, propertyIdSource: IdSource!, reviewId: ID!, body: InputLocalizedString!): UpdatedReviewResponse!
  createNotificationCallbackConfig(input: CreateNotificationCallbackConfigInput!): CreateNotificationCallbackConfigPayload
  updateNotificationCallbackConfig(input: UpdateNotificationCallbackConfigInput!): UpdateNotificationCallbackConfigPayload
  deleteNotificationCallbackConfig(input: DeleteNotificationCallbackConfigInput!): DeleteNotificationCallbackConfigPayload
  refreshNotificationCallbackConfigSecret(input: RefreshNotificationCallbackConfigSecretInput!): RefreshNotificationCallbackConfigSecretPayload
  subscribeNotificationEventType(input: SubscribeNotificationEventTypeInput!): SubscribeNotificationEventTypePayload
  unsubscribeNotificationEventType(input: UnsubscribeNotificationEventTypeInput!): UnsubscribeNotificationEventTypePayload
  updateNotificationEventTypeSubscription(input: UpdateNotificationEventTypeSubscriptionInput!): UpdateNotificationEventTypeSubscriptionPayload
  sendTestNotification(input: SendTestNotificationInput!): SendTestNotificationPayload
}
`
