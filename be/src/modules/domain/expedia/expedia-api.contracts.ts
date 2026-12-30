/** An object of the GraphQL schema as a resolver answers it; the schema, not this type, says its members. */
export type ExpediaNode = Readonly<Record<string, unknown>>

/** The root resolvers of one area of the schema; GraphQL calls each with the arguments the schema declares. */
export type ExpediaRoots = Readonly<Record<string, (args: never) => unknown>>

/** An id with whose id it is. */
export interface ExpediaIdFilter {
    /** The id. */
    readonly id: string
    /** Whose id it is. */
    readonly idSource?: string
}

/** An itinerary reference to look for. */
export interface ExpediaItineraryFilter {
    /** The reference. */
    readonly itineraryReference: string
}

/** Which way a list is ordered. */
export type ExpediaSortOrder = "ASC" | "DESC"

/** A window of moments. */
export interface ExpediaMoments {
    /** The first. */
    readonly from: string
    /** The last. */
    readonly to: string
}

/** A range of moments with how its ends count. */
export interface ExpediaCreationRange extends ExpediaMoments {
    /** Whether the ends are counted. */
    readonly operator?: "INCLUSIVE" | "EXCLUSIVE" | null
}

/** The `filters` of the property lists. */
export interface ExpediaCreationFilters {
    /** The creation range, at most thirty days long and at most a year back. */
    readonly creationDateTime: ExpediaCreationRange
}

/** The `orderBy` of a list of messages or threads. */
export interface ExpediaListOrder {
    /** Which way round. */
    readonly order?: ExpediaSortOrder | null
}

/** One page of a list. */
export interface ExpediaPage<T> {
    /** The records. */
    readonly elements: ReadonlyArray<T>
    /** How many there are in all. */
    readonly totalCount: number
    /** The cursor of the next page, or null on the last. */
    readonly cursor: string | null
}

/** The `reservation` filter of reviews. */
export interface ExpediaReviewStayFilter {
    /** By reservation id. */
    readonly reservationIds?: ReadonlyArray<ExpediaIdFilter> | null
}

/** The `filter` of reviews. */
export interface ExpediaReviewFilter {
    /** By brand. */
    readonly brandNames?: ReadonlyArray<string> | null
    /** By the day it was made. */
    readonly createdDate?: ExpediaMoments | null
    /** By the day it last changed. */
    readonly updatedDate?: ExpediaMoments | null
    /** By whether the property answered. */
    readonly hasOwnerResponse?: boolean | null
    /** By review id. */
    readonly reviewId?: string | null
    /** By source. */
    readonly source?: string | null
    /** By stay. */
    readonly reservation?: ExpediaReviewStayFilter | null
}

/** The `orderBy` of reviews. */
export interface ExpediaReviewOrder {
    /** By the day it was made. */
    readonly createdDateTime?: ExpediaSortOrder | null
    /** By the day it last changed. */
    readonly lastUpdatedDateTime?: ExpediaSortOrder | null
}

/** One page of reviews. */
export interface ExpediaReviewPage {
    /** How many there are in all. */
    readonly totalCount: number
    /** The cursor of the next page, or null on the last. */
    readonly cursor: string | null
    /** The reviews. */
    readonly reviews: ReadonlyArray<ExpediaNode>
}

/** The brands a score is asked for. */
export interface ExpediaBrandFilter {
    /** The brands. */
    readonly brandNames: ReadonlyArray<string>
}

/** The arguments of `aggregatedReviews`. */
export interface ExpediaScoreArgs {
    /** The brands. */
    readonly filters: ExpediaBrandFilter
}

/** A localized text as sent. */
export interface ExpediaLocalizedInput {
    /** The BCP 47 tag. */
    readonly locale: string
    /** The words. */
    readonly value: string
}

/** The arguments of `setReviewResponse`. */
export interface ExpediaResponseArgs {
    /** The property. */
    readonly propertyId: string
    /** The review. */
    readonly reviewId: string
    /** The answer. */
    readonly body: ExpediaLocalizedInput
}

/** An argument that is one id. */
export interface ExpediaIdArgs {
    /** The id. */
    readonly id: string
}

/** The one argument of a mutation. */
export interface ExpediaArgs<T> {
    /** The input. */
    readonly input: T
}

/** What every input of a reservation mutation says. */
export interface ExpediaStayInput {
    /** Given back as sent. */
    readonly clientMutationId?: string | null
    /** The property. */
    readonly propertyId: string
    /** The reservation. */
    readonly reservationId: string
}

/** The input of `confirmReservationNotification`. */
export interface ExpediaConfirmInput extends ExpediaStayInput {
    /** The partner's own code. */
    readonly confirmationCode: string
    /** The token of the notification. */
    readonly confirmationToken: string
    /** What the notification said. */
    readonly actionType: string
}

/** The input of a mutation that gives a reason. */
export interface ExpediaReasonInput extends ExpediaStayInput {
    /** The reason. */
    readonly reason: string
}

/** The input of `changeReservationReconciliation`. */
export interface ExpediaChangeInput extends ExpediaStayInput {
    /** The new arrival day. */
    readonly checkInDate: string
    /** The new departure day. */
    readonly checkOutDate: string
}

/** An amount of money as sent. */
export interface ExpediaMoneyInput {
    /** The number. */
    readonly amount: string | number
}

/** The input of `refundReservation`. */
export interface ExpediaRefundInput extends ExpediaStayInput {
    /** What is given back. */
    readonly refund: ExpediaMoneyInput
}

/** The input of `resolveTravelerCancellationWaiverRequest`. */
export interface ExpediaWaiverInput extends ExpediaStayInput {
    /** What the property decides. */
    readonly decision: "APPROVE" | "DENY"
    /** The token of the request. */
    readonly waiverRequestToken: string
}

/** The input of `replayUndeliveredNotifications`. */
export interface ExpediaReplayInput {
    /** Given back as sent. */
    readonly clientMutationId?: string | null
    /** Which event. */
    readonly eventType: string
    /** Which moments. */
    readonly creationDateTime?: ExpediaMoments | null
}

/** The input of `createNotificationCallbackConfig`. */
export interface ExpediaCreateCallbackInput {
    /** The key sent back in the `api-key` header. */
    readonly apiKey: string
    /** Where to post. */
    readonly callbackUrl: string
    /** The contact address. */
    readonly contactEmail: string
    /** How long to wait, in seconds. */
    readonly requestTimeoutSeconds?: number | null
}

/** The input of `updateNotificationCallbackConfig`. */
export interface ExpediaUpdateCallbackInput {
    /** The configuration. */
    readonly callbackConfigId: string
    /** A new key. */
    readonly apiKey?: string | null
    /** A new address. */
    readonly callbackUrl?: string | null
    /** A new contact. */
    readonly contactEmail?: string | null
    /** A new wait. */
    readonly requestTimeoutSeconds?: number | null
}

/** The input that names a configuration. */
export interface ExpediaCallbackInput {
    /** The configuration. */
    readonly callbackConfigId: string
}

/** The input of `refreshNotificationCallbackConfigSecret`. */
export interface ExpediaSecretInput extends ExpediaCallbackInput {
    /** Whether the former secret still signs for a while. */
    readonly keepExistingSecretActive: boolean
}

/** The input that names an event type. */
export interface ExpediaEventInput {
    /** The event name. */
    readonly eventType: string
}

/** The input of `subscribeNotificationEventType` and of its update. */
export interface ExpediaSubscribeInput extends ExpediaEventInput {
    /** The configuration that takes it. */
    readonly callbackConfigId: string
}

/** The input of `sendTestNotification`. */
export interface ExpediaTestInput extends ExpediaEventInput {
    /** The payload to send. */
    readonly payload: unknown
}

/** The `filters` of undelivered notifications. */
export interface ExpediaUndeliveredFilters {
    /** By event. */
    readonly eventType?: string | null
    /** By moment. */
    readonly creationDateTime?: ExpediaMoments | null
}

/** The arguments of `undeliveredNotifications`. */
export interface ExpediaUndeliveredArgs {
    /** Records per page. */
    readonly limit?: number | null
    /** The cursor of the page. */
    readonly cursor?: string | null
    /** What to keep. */
    readonly filters: ExpediaUndeliveredFilters
}

/** The arguments of `property`. */
export interface ExpediaPropertyArgs {
    /** The id. */
    readonly id: string
    /** Whose id it is. */
    readonly idSource?: string | null
}

/** One change after check-in that is not open, with why. */
export interface ExpediaClosedScenario {
    /** The change. */
    readonly scenario: string
    /** Why. */
    readonly reason: string
}

/** Which changes after check-in a reservation may still take. */
export interface ExpediaReconciliation {
    /** The open ones. */
    readonly validScenarios: ReadonlyArray<string>
    /** The closed ones. */
    readonly invalidScenarios: ReadonlyArray<ExpediaClosedScenario>
}
