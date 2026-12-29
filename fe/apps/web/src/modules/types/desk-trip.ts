/** One booking as eBooking writes it. */
export interface TripBookingView {
    readonly id: string
    readonly guest: string
    readonly counts: string
    /** Rooms and guests, as the detail writes them. */
    readonly stayed: string
    readonly room: string
    readonly status: "Pending" | "Reserved" | "Failed" | "OnHold" | "Cancelled"
    readonly statusText: string
    /** True while the guest's cancel waits for the hotel. */
    readonly isCancelAsked: boolean
    readonly checkIn: string
    readonly checkOut: string
    readonly nights: string
    readonly bookedOn: string
    readonly remark: string
    readonly confirmationNo: string
    readonly total: string
}

/** One message of a chat. */
export interface TripDeskLine {
    readonly id: string
    readonly side: "guest" | "hotel" | "system"
    readonly text: string
    readonly time: string
}

/** One chat with a guest. */
export interface TripChatView {
    readonly id: string
    readonly guest: string
    readonly reservationId: string
    readonly preview: string
    readonly time: string
    /** The day the chat began. */
    readonly day: string
    readonly isClosed: boolean
    readonly lines: ReadonlyArray<TripDeskLine>
}

/** The hotel's records as Trip eBooking shows them, and the fixed words of the app. */
export interface TripDeskData {
    readonly hotel: string
    readonly hotelId: string
    readonly unprocessed: number
    readonly openChats: number
    /** The figures of the home page, from the bookings the hotel confirmed. */
    readonly revenue: string
    readonly roomNights: number
    readonly dailyRate: string
    readonly confirmed: number
    readonly bookings: ReadonlyArray<TripBookingView>
    readonly chats: ReadonlyArray<TripChatView>
    readonly words: Readonly<Record<string, string>>
}

/** What was booked, as the simulator holds it. */
interface TripHotelStay {
    readonly checkIn: string
    readonly checkOut: string
    readonly rooms: number
    readonly adults: number
    readonly roomTypeCode: string
    readonly remark: string
}

/** One booking as the simulator holds it. */
interface TripHotelBooking {
    readonly tripReservationId: string
    readonly profileId: string
    readonly guestName: string
    readonly stay: TripHotelStay
    readonly status: TripBookingView["status"]
    readonly cancelAsked?: boolean | undefined
    readonly hotelConfirmationNo: string
    readonly createdAt: string
}

/** One message as the simulator holds it. */
interface TripHotelMessage {
    readonly id: string
    readonly from: "Guest" | "HotelCustomerService" | "System"
    readonly content: Readonly<Record<string, unknown>>
    readonly at: string
}

/** One chat as the simulator holds it. */
interface TripHotelChat {
    readonly chatGroupId: string
    readonly profileId: string
    readonly guestName: string
    readonly reservationId: string
    readonly closed: boolean
    readonly messages: ReadonlyArray<TripHotelMessage>
}

/** One room kind as the simulator holds it. */
interface TripHotelRoom {
    readonly roomTypeCode: string
    readonly name: string
    readonly nightBeforeTax: number
}

/** The hotel in Trip.com's data. */
export interface TripHotelState {
    readonly property: Readonly<Record<"hotelCode" | "name", string>>
    readonly rooms: ReadonlyArray<TripHotelRoom>
    readonly bookings: ReadonlyArray<TripHotelBooking>
    readonly chats: ReadonlyArray<TripHotelChat>
}
