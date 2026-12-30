/** One rate plan of a room. */
export interface TravelokaRatePlan {
    /** `RatePlanCode`. */
    readonly code: string
    /** Its name. */
    readonly name: string
    /** Price of one night before tax, whole VND. */
    readonly nightBeforeTax: number
}

/** One room kind the hotel sells on Traveloka. */
export interface TravelokaRoom {
    /** `RoomTypeCode`. */
    readonly roomTypeCode: string
    /** Its name. */
    readonly name: string
    /** The rate plans it is sold with. */
    readonly ratePlans: ReadonlyArray<TravelokaRatePlan>
    /** Adults it takes. */
    readonly adults: number
    /** Children it takes. */
    readonly children: number
}

/** What the hotel pushed for one night of a room, or of one of its rate plans. */
export interface TravelokaAriRow {
    /** The room kind. */
    readonly roomTypeCode: string
    /** The rate plan; empty when pushed for the whole room. */
    readonly ratePlanCode: string
    /** `YYYY-MM-DD`. */
    readonly date: string
    /** Rooms left to sell; null when never pushed. */
    bookingLimit: number | null
    /** Nothing is sold this night. */
    closed: boolean
    /** No arrival this night. */
    closedToArrival: boolean
    /** No departure this night. */
    closedToDeparture: boolean
}

/** What the traveller chose, from which the messages are built. */
export interface TravelokaStay {
    /** `YYYY-MM-DD`. */
    checkIn: string
    /** `YYYY-MM-DD`. */
    checkOut: string
    /** Rooms; one `RoomStay` each. */
    rooms: number
    /** Adults in each room. */
    adults: number
    /** The room kind. */
    roomTypeCode: string
    /** The rate plan. */
    ratePlanCode: string
    /** A request to the hotel; empty for none. */
    request: string
}

/** One booking of a traveller. */
export interface TravelokaBooking {
    /** Traveloka's booking id, digits. */
    readonly id: string
    /** The person who booked. */
    readonly profileId: string
    /** The name the booking carries. */
    readonly guestName?: string
    /** What was booked. */
    stay: TravelokaStay
    /** The last message about it. */
    status: "Commit" | "Modify" | "Cancel"
    /** Whether the app took the last message; absent until it answered. */
    accepted?: boolean
    /** The app's own number for it. */
    providerRef?: string
    /** The code of the app's refusal; empty for none. */
    errorCode?: string
    /** The simulated ISO instant it was made. */
    readonly createdAt: string
}

/** The hotel as Traveloka knows it. */
export interface TravelokaHotel {
    /** `HotelCode`. */
    hotelCode: string
    /** The name guests see. */
    name: string
}

/** What the simulator keeps of one hotel on Traveloka. */
export interface TravelokaState {
    /** The hotel: code and name. */
    hotel: TravelokaHotel
    /** The rooms sold. */
    readonly rooms: ReadonlyArray<TravelokaRoom>
    /** What the hotel pushed. */
    ari: Array<TravelokaAriRow>
    /** Newest first, so that a form opens on the newest. */
    bookings: Array<TravelokaBooking>
}
