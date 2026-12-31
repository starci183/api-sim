import type { BadgeTone } from "@starci/grammar/common"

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
    readonly nightly: number
    readonly currency: string
    readonly specialRequest: string | null
    readonly createdAt: string
}

/** One message as the desk reads it. */
export interface ExpediaStateMessage {
    readonly id: string
    readonly fromRole: string
    readonly body: string
    readonly createdAt: string
}

/** The answer of the property to a review. */
export interface ExpediaStateResponse {
    readonly status: string
    readonly body: string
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
    readonly body: string
    readonly rating: number
    readonly createdAt: string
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

/** The list of reservations a booking stands in. */
export type ExpediaTab = "upcoming" | "past" | "cancelled"

/** One reservation as the app writes it. */
export interface ExpediaReservationView {
    readonly id: string
    readonly guest: string
    readonly tab: ExpediaTab
    readonly statusText: string
    readonly tone: BadgeTone
    readonly checkIn: string
    readonly checkOut: string
    readonly nights: string
    readonly guests: string
    readonly total: string
    readonly bookedOn: string
    /** Empty where the guest asked for nothing. */
    readonly request: string
    /** Empty until the hotel confirms. */
    readonly confirmationCode: string
    /** Empty until the guest is checked in. */
    readonly checkedIn: string
    /** Empty where no thread was opened. */
    readonly threadId: string
}

/** One message of a thread. */
export interface ExpediaLineView {
    readonly id: string
    readonly side: "guest" | "property"
    readonly text: string
    readonly time: string
}

/** One thread with a guest. */
export interface ExpediaThreadView {
    readonly id: string
    readonly guest: string
    readonly reservationId: string
    readonly stay: string
    readonly preview: string
    readonly time: string
    /** True while the guest wrote last. */
    readonly isWaiting: boolean
    readonly lines: ReadonlyArray<ExpediaLineView>
}

/** One review as the app writes it. */
export interface ExpediaReviewView {
    readonly id: string
    readonly guest: string
    readonly stay: string
    readonly rating: number
    readonly ratingText: string
    readonly title: string
    readonly body: string
    readonly stageText: string
    readonly tone: BadgeTone
    /** What the property has to read about where the review stands; empty when nothing. */
    readonly notice: string
    /** Empty until the property answers. */
    readonly response: string
}

/** Everything the screens of the app draw. */
export interface ExpediaDeskData {
    readonly property: string
    readonly propertyId: string
    readonly today: string
    readonly arriving: ReadonlyArray<ExpediaReservationView>
    readonly departing: ReadonlyArray<ExpediaReservationView>
    readonly inHouse: ReadonlyArray<ExpediaReservationView>
    readonly reservations: ReadonlyArray<ExpediaReservationView>
    readonly threads: ReadonlyArray<ExpediaThreadView>
    /** The newest first. */
    readonly reviews: ReadonlyArray<ExpediaReviewView>
    /** The words of the app itself, the same in every language. */
    readonly words: Readonly<Record<string, string>>
}
