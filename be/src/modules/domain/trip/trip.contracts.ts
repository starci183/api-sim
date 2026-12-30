/** Where a booking stands, as the hotel has said so far. */
export type TripBookingStatus = "Pending" | "Reserved" | "Failed" | "OnHold" | "Cancelled"

/** The check-in report a hotel may send for a booking. */
export type TripAuditType = "X" | "N" | "I" | "O"

/** One room kind the hotel sells on Trip.com. */
export interface TripRoom {
    /** `roomTypeCode`. */
    readonly roomTypeCode: string
    /** Name shown to guests. */
    readonly name: string
    /** `ratePlanCode` sold with it. */
    readonly ratePlanCode: string
    /** Price of one night before tax, whole VND. */
    readonly nightBeforeTax: number
}

/** The hotel as Trip.com knows it. */
export interface TripProperty {
    /** `hotelCode`. */
    hotelCode: string
    /** The name guests see. */
    name: string
}

/** The eBooking account that answers guests for the property. */
export interface TripImAccount {
    /** The account name. */
    readonly accountName: string
    /** 1 property, 2 management company. */
    readonly accountType: 1 | 2
}

/** What the guest chose, from which the booking message is built. */
export interface TripStay {
    /** `YYYY-MM-DD`. */
    checkIn: string
    /** `YYYY-MM-DD`. */
    checkOut: string
    /** Rooms booked. */
    rooms: number
    /** Adults per room. */
    adults: number
    /** The room kind. */
    roomTypeCode: string
    /** Words of the guest to the hotel; empty when none. */
    remark: string
}

/** One booking the guest made. */
export interface TripBooking {
    /** Trip's own booking id, digits. */
    readonly tripReservationId: string
    /** The person who booked. */
    readonly profileId: string
    /** The name the booking carries. */
    readonly guestName?: string
    /** What was booked. */
    stay: TripStay
    /** Where it stands. */
    status: TripBookingStatus
    /** The hotel's own booking number; empty until the hotel reported it. */
    supplierReservationId: string
    /** The confirmation number of the hotel; empty until reported. */
    hotelConfirmationNo: string
    /** The last check-in report, or null. */
    audit: TripAuditType | null
    /** The simulated ISO instant it was made. */
    readonly createdAt: string
    /** True from the guest's cancel until the hotel has taken or refused it. */
    cancelAsked?: boolean
}

/** Who wrote a chat message. */
export type TripSender = "Guest" | "HotelCustomerService" | "System"

/** One message of a chat. `type` 0 text, 1 image, 2 card, 1003 closed. */
export interface TripMessage {
    /** The message id. */
    readonly id: string
    /** Who wrote it. */
    readonly from: TripSender
    /** Its kind. */
    readonly type: 0 | 1 | 2 | 1003
    /** What it carries, in the documented shape of its kind. */
    readonly content: Readonly<Record<string, unknown>>
    /** The simulated ISO instant. */
    readonly at: string
}

/** One chat group between a guest and the property. */
export interface TripChat {
    /** `chatGroupId`. */
    readonly chatGroupId: string
    /** The guest. */
    readonly profileId: string
    /** The name the guest writes under. */
    readonly guestName?: string
    /** The booking it is about; empty for none. */
    readonly reservationId: string
    /** Who opened it; a chat the property opened expires without an answer. */
    readonly openedBy: "guest" | "property"
    /** The simulated ISO instant it was opened. */
    readonly openedAt: string
    /** True once customer service closed it or it expired. */
    closed: boolean
    /** Oldest first. */
    messages: Array<TripMessage>
}

/** What the simulator keeps of one hotel on Trip.com. */
export interface TripState {
    /** The hotel: code and the name guests see. */
    property: TripProperty
    /** The account that answers guests; null when none is bound. */
    imAccount: TripImAccount | null
    /** The rooms sold. */
    readonly rooms: ReadonlyArray<TripRoom>
    /** Newest first, so that a form opens on the newest. */
    bookings: Array<TripBooking>
    /** Newest first, so that a form opens on the newest. */
    chats: Array<TripChat>
}
