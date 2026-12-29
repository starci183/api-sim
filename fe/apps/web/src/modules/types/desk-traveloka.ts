/** One booking as TERA writes it. */
export interface TravelokaBookingView {
    readonly id: string
    /** The id as the list writes it. */
    readonly reference: string
    readonly guest: string
    readonly room: string
    readonly plan: string
    readonly status: "Commit" | "Modify" | "Cancel"
    readonly statusText: string
    readonly checkIn: string
    readonly checkOut: string
    readonly bookedOn: string
    readonly request: string
    readonly total: string
    /** What the partner system said of the last message about it. */
    readonly acknowledgement: string
    readonly isAccepted: boolean
    readonly providerRef: string
}

/** One night of one room as the partner system pushed it. */
export interface TravelokaDeskNight {
    readonly date: string
    readonly available: string
    readonly isClosed: boolean
    readonly noArrival: boolean
    readonly noDeparture: boolean
}

/** One room and what is left of it, night by night. */
export interface TravelokaDeskRoom {
    readonly id: string
    readonly name: string
    readonly nights: ReadonlyArray<TravelokaDeskNight>
}

/** The hotel's records as TERA shows them, and the fixed words of the app. */
export interface TravelokaDeskData {
    readonly hotel: string
    readonly hotelId: string
    readonly today: string
    /** The bookings that arrive today, and those that leave today. */
    readonly arriving: ReadonlyArray<TravelokaBookingView>
    readonly leaving: ReadonlyArray<TravelokaBookingView>
    /** The line of new and canceled bookings on the home. */
    readonly counts: string
    readonly newCount: number
    readonly canceledCount: number
    readonly bookings: ReadonlyArray<TravelokaBookingView>
    readonly rooms: ReadonlyArray<TravelokaDeskRoom>
    readonly words: Readonly<Record<string, string>>
}

/** What was booked, as the simulator holds it. */
interface TravelokaHotelStay {
    readonly checkIn: string
    readonly checkOut: string
    readonly rooms: number
    readonly adults: number
    readonly roomTypeCode: string
    readonly ratePlanCode: string
    readonly request: string
}

/** One booking as the simulator holds it. */
interface TravelokaHotelBooking {
    readonly id: string
    readonly profileId: string
    readonly guestName: string
    readonly stay: TravelokaHotelStay
    readonly status: TravelokaBookingView["status"]
    readonly accepted?: boolean | undefined
    readonly providerRef?: string | undefined
    readonly createdAt: string
}

/** One pushed night as the simulator holds it. */
interface TravelokaHotelNight {
    readonly roomTypeCode: string
    readonly ratePlanCode: string
    readonly date: string
    readonly bookingLimit: number | null
    readonly closed: boolean
    readonly closedToArrival: boolean
    readonly closedToDeparture: boolean
}

/** One rate plan as the simulator holds it. */
interface TravelokaHotelPlan {
    readonly code: string
    readonly name: string
    readonly nightBeforeTax: number
}

/** One room kind as the simulator holds it. */
interface TravelokaHotelRoom {
    readonly roomTypeCode: string
    readonly name: string
    readonly ratePlans: ReadonlyArray<TravelokaHotelPlan>
}

/** The hotel in Traveloka's data. */
export interface TravelokaHotelState {
    readonly hotel: Readonly<Record<"hotelCode" | "name", string>>
    readonly rooms: ReadonlyArray<TravelokaHotelRoom>
    readonly ari: ReadonlyArray<TravelokaHotelNight>
    readonly bookings: ReadonlyArray<TravelokaHotelBooking>
}
