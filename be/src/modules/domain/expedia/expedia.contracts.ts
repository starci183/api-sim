/** Who collects the money of a reservation. */
export type ExpediaBusinessModel = "EXPEDIA_COLLECT" | "HOTEL_COLLECT"

/** What a reservation notification says happened. */
export type ExpediaActionType = "BOOKED" | "MODIFIED" | "CANCELLED"

/** One made-up reservation. */
export interface ExpediaReservation {
    /** The Expedia reservation id, a decimal string. */
    readonly id: string
    /** The id the messaging API names it by. */
    readonly uuid: string
    /** ISO 8601 UTC time it was made. */
    readonly createdAt: string
    /** ISO 8601 UTC time of the latest change. */
    updatedAt: string
    /** Where it stands. */
    status: "BOOKED" | "CANCELLED"
    /** Who collects the money. */
    readonly businessModel: ExpediaBusinessModel
    /** `YYYY-MM-DD`. */
    checkInDate: string
    /** `YYYY-MM-DD`. */
    checkOutDate: string
    /** Adults. */
    adultCount: number
    /** The guest who booked. */
    readonly profileId: string
    /** The guest's given name. */
    readonly firstName: string
    /** The guest's family name. */
    readonly lastName: string
    /** An address at `example.test`. */
    readonly email: string
    /** An invented number, `84` first. */
    readonly phone: string
    /** Price of one night in whole units of `currency`, before tax. */
    nightly: number
    /** ISO 4217 code of the prices. */
    readonly currency: string
    /** What the guest asked for, or null. */
    readonly specialRequest: string | null
    /** The token of the latest notification, which a confirmation gives back. */
    confirmationToken: string
    /** What the latest notification said. */
    actionType: ExpediaActionType
    /** The partner's own code once it confirmed the latest notification, or null. */
    confirmationCode: string | null
    /** ISO 8601 UTC time the guest was marked as checked in, or null. */
    checkedInAt: string | null
    /** True once the property reported the guest's card. */
    isCardInvalid: boolean
    /** What a change after check-in did, or null. */
    reconciliation: "CANCELLED" | "CHANGED" | "REFUNDED" | null
    /** The token of an open cancellation waiver request, or null. */
    waiverToken: string | null
}

/** One message of a thread. */
export interface ExpediaMessage {
    /** A UUID. */
    readonly id: string
    /** Who wrote it. */
    readonly fromRole: "TRAVELER" | "SUPPLIER"
    /** A message type of the documentation, such as `FREE_TEXT`. */
    readonly type: string
    /** The words. */
    readonly body: string
    /** ISO 8601 UTC time it was sent. */
    readonly createdAt: string
    /** Where its moderation stands. */
    reviewStatus: "IN_REVIEW" | "ACCEPTED" | "BLOCKED"
}

/** The thread of one reservation. */
export interface ExpediaThread {
    /** A UUID. */
    readonly id: string
    /** The reservation it is about. */
    readonly reservationId: string
    /** ISO 8601 UTC time it was made. */
    readonly createdAt: string
    /** Every message, oldest first. */
    readonly messages: Array<ExpediaMessage>
}

/** The property's answer to a review. */
export interface ExpediaReviewResponse {
    /** The words. */
    readonly body: string
    /** The BCP 47 tag the app sent. */
    readonly locale: string
    /** Where its moderation stands. */
    status: "SUBMITTED" | "APPROVED" | "REJECTED"
    /** ISO 8601 UTC time it was sent. */
    readonly createdAt: string
    /** ISO 8601 UTC time of the latest change. */
    updatedAt: string
}

/** One review of a stay. */
export interface ExpediaReview {
    /** Twenty-four hex characters. */
    readonly id: string
    /** The reservation that stayed. */
    readonly reservationId: string
    /** ISO 8601 UTC time it was submitted. */
    readonly createdAt: string
    /** ISO 8601 UTC time of the latest change. */
    updatedAt: string
    /** Only an approved review is returned by the API. */
    status: "PENDING" | "APPROVED"
    /** A short heading. */
    readonly title: string
    /** The words. */
    readonly body: string
    /** Stars, 1 to 5. */
    readonly rating: number
    /** The property's answer, or null. */
    response: ExpediaReviewResponse | null
}

/** One callback configuration of the notification service. */
export interface ExpediaCallback {
    /** A UUID. */
    readonly id: string
    /** Where notifications are posted. */
    callbackUrl: string
    /** The contact address given. */
    contactEmail: string
    /** How long the sender waits, in seconds. */
    requestTimeoutSeconds: number
    /** The key sent back in the `api-key` header. */
    apiKey: string
    /** The key of the signature. */
    secret: string
    /** `YYYY-MM-DDTHH:mm:ss` of the secret's end. */
    secretExpirationDateTime: string
    /** The former secret while it still signs, or null. */
    previousSecret: string | null
    /** When the former secret stops, or null. */
    previousSecretExpirationDateTime: string | null
}

/** Which callback configuration takes an event type. */
export interface ExpediaSubscription {
    /** The event name. */
    readonly eventType: string
    /** The configuration it goes to. */
    callbackConfigId: string
}

/** A notification the app did not take. */
export interface ExpediaNotice {
    /** The `notification_id` of the body. */
    readonly notificationId: string
    /** The event name. */
    readonly eventType: string
    /** ISO 8601 UTC time the event happened. */
    readonly createdAt: string
    /** The `payload` member of the body. */
    readonly payload: Readonly<Record<string, unknown>>
}

/** A notification with why it failed. */
export interface ExpediaUndelivered extends ExpediaNotice {
    /** A code of the failure. */
    readonly errorCode: string
    /** One sentence of the failure. */
    readonly errorMessage: string
}

/** What one test notification came to. */
export interface ExpediaTestOutcome {
    /** The `notification_id` that was tried. */
    readonly notificationId: string
    /** The HTTP status answered, or null when no answer came. */
    readonly status: number | null
    /** True when the app took it. */
    readonly isDelivered: boolean
}

/** One token the app was given. */
export interface ExpediaToken {
    /** The value of `Authorization: Bearer`. */
    readonly value: string
    /** ISO 8601 UTC time it stops working. */
    readonly expiresAt: string
    /** False once expired from the control screens. */
    valid: boolean
}

/** Everything the Expedia simulator holds for one shop. */
export interface ExpediaState {
    /** The name of the property. */
    propertyName: string
    /** The Expedia property id, from the shop's account. */
    propertyId: string
    /** The id of the kept photo of the property, or null. */
    propertyLogo: string | null
    /** The street address of the property; empty for none. */
    propertyAddress: string
    /** Reservations, newest first. */
    reservations: Array<ExpediaReservation>
    /** Threads with guests. */
    threads: Array<ExpediaThread>
    /** Reviews, newest first. */
    reviews: Array<ExpediaReview>
    /** Callback configurations. */
    callbacks: Array<ExpediaCallback>
    /** Event type subscriptions. */
    subscriptions: Array<ExpediaSubscription>
    /** Notifications the app did not take, oldest first. */
    undelivered: Array<ExpediaUndelivered>
    /** The latest test notifications. */
    tests: Array<ExpediaTestOutcome>
    /** Tokens handed out, newest last. */
    tokens: Array<ExpediaToken>
}
