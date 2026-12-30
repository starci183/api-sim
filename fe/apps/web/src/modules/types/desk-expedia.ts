/** One reservation as the desk of Expedia reads it. */
export interface ExpediaStateReservation {
    readonly id: string
    readonly status: string
    readonly checkInDate: string
    readonly checkOutDate: string
    readonly adultCount: number
    readonly profileId: string
    readonly firstName: string
    readonly lastName: string
    readonly confirmationCode: string | null
    readonly checkedInAt: string | null
    readonly waiverToken: string | null
}

/** One message as the desk reads it. */
export interface ExpediaStateMessage {
    readonly fromRole: string
    readonly body: string
    readonly createdAt: string
}

/** The answer of the property to a review. */
export interface ExpediaStateResponse {
    readonly status: string
}

/** The thread of one reservation as the desk reads it. */
export interface ExpediaStateThread {
    readonly id: string
    readonly reservationId: string
    readonly messages: ReadonlyArray<ExpediaStateMessage>
}

/** One review as the desk reads it. */
export interface ExpediaStateReview {
    readonly id: string
    readonly reservationId: string
    readonly status: string
    readonly title: string
    readonly rating: number
    readonly response: ExpediaStateResponse | null
}

/** What Expedia holds of the property of one shop. */
export interface ExpediaStateData {
    readonly propertyName: string
    readonly propertyId: string
    readonly propertyAddress: string
    readonly reservations: ReadonlyArray<ExpediaStateReservation>
    readonly threads: ReadonlyArray<ExpediaStateThread>
    readonly reviews: ReadonlyArray<ExpediaStateReview>
}
