import { tripStateOf } from "@/modules/vendor-state"
import { hotelTime, hotelWeekDay, nightsOf } from "./hotel-date"
import type {
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
    TripBookingView,
    TripChatView,
    TripDeskData,
    TripHotelState,
} from "@/modules/types"
import type { BadgeTone } from "@starci/grammar/common"

/** The fixed words of the app; they are Trip.com's own, so they are the same in both languages. */
const APP_WORDS = [
    "home",
    "reservations",
    "calendar",
    "messages",
    "more",
    "bookingDate",
    "checkInDate",
    "all",
    "unprocessed",
    "confirmed",
    "rejected",
    "noReservations",
    "checkIn",
    "checkOut",
    "bookingNo",
    "room",
    "guests",
    "specialRequests",
    "confirmationNo",
    "paymentDetail",
    "total",
    "other",
    "bookedOn",
    "reject",
    "confirm",
    "submit",
    "cancel",
    "rejectTitle",
    "rejectText",
    "loading",
    "noMessages",
    "responseTime",
    "messagesPill",
    "support",
    "closed",
    "translation",
    "reservationPill",
    "history",
    "write",
    "overview",
    "lastDays",
    "revenue",
    "roomNights",
    "dailyRate",
    "searchViews",
    "pageViews",
    "bookingsFigure",
    "notPlayed",
    "back",
    "chat",
    "cancelAsked",
    "messageTitle",
    "reservation",
] as const

const TONES: Readonly<Record<TripBookingView["status"], BadgeTone>> = {
    Pending: "warning",
    OnHold: "warning",
    Reserved: "success",
    Failed: "danger",
    Cancelled: "muted",
}

/** The guest as eBooking writes a name: the family name, a stroke, the rest, in capitals. */
const guestName = (name: string): string => {
    const [family, ...rest] = name.trim().split(" ")
    return rest.length === 0 ? name.toLocaleUpperCase("vi") : `${family}/${rest.join(" ")}`.toLocaleUpperCase("vi")
}

const bookingOf = (
    booking: TripHotelState["bookings"][number],
    state: TripHotelState,
    words: DeskWords,
): TripBookingView => {
    const { stay } = booking
    const nights = nightsOf(stay)
    const isCancelAsked = booking.cancelAsked === true && booking.status !== "Cancelled"
    const room = state.rooms.find((each) => each.roomTypeCode === stay.roomTypeCode)
    return {
        id: booking.tripReservationId,
        guest: guestName(booking.guestName),
        counts: words("counts", { nights, guests: stay.adults * stay.rooms, rooms: stay.rooms }),
        room: room?.name ?? stay.roomTypeCode,
        status: booking.status,
        statusText: words(isCancelAsked ? "app.cancelAsked" : `status.${booking.status}`),
        isCancelAsked,
        stayed: words("rooms", { rooms: stay.rooms, guests: stay.adults * stay.rooms }),
        checkIn: hotelWeekDay(stay.checkIn, words, "shortDate"),
        checkOut: hotelWeekDay(stay.checkOut, words, "shortDate"),
        nights: words("nights", { nights }),
        bookedOn: hotelWeekDay(booking.createdAt, words, "longDate"),
        remark: stay.remark,
        confirmationNo: booking.hotelConfirmationNo,
        total: words("money", { value: (room?.nightBeforeTax ?? 0) * nights * stay.rooms }),
    }
}

/** What one message says: its words, else the kind of thing it carries. */
const lineText = (content: Readonly<Record<string, unknown>>, words: DeskWords): string => {
    const said = [content.text, content.title, content.tip].find((each) => typeof each === "string" && each !== "")
    return typeof said === "string" ? said : words("app.picture")
}

const SIDES = { Guest: "guest", System: "system", HotelCustomerService: "hotel" } as const

const chatOf = (chat: TripHotelState["chats"][number], words: DeskWords): TripChatView => {
    const lines = chat.messages.map((message) => ({
        id: message.id,
        side: SIDES[message.from],
        text: lineText(message.content, words),
        time: hotelTime(message.at),
    })) satisfies TripChatView["lines"]
    return {
        id: chat.chatGroupId,
        guest: guestName(chat.guestName),
        reservationId: chat.reservationId,
        preview: lines.at(-1)?.text ?? "",
        time: lines.at(-1)?.time ?? "",
        day: chat.messages[0] ? hotelWeekDay(chat.messages[0].at, words, "shortDate") : "",
        isClosed: chat.closed,
        lines,
    }
}

/** What the guest still does with a booking; eBooking has no button for it, so it stands beside the phone. */
const guestJobs = (booking: TripBookingView, words: DeskWords): ReadonlyArray<DeskJob> => {
    if (booking.status === "Cancelled" || booking.status === "Failed") return []
    const reservationId = booking.id
    return (
        [
            ["change", { reservationId, hard: true }],
            ["cancel", { reservationId }],
        ] as const
    )
        .filter(([action]) => action === "change" || !booking.isCancelAsked)
        .map(([action, body]) => ({
            id: action,
            label: words(`jobs.${action}`),
            aside: words("aside"),
            isDanger: false,
            run: { action, body },
            ask: null,
        }))
}

const hotelJobs = (booking: TripBookingView, words: DeskWords): ReadonlyArray<DeskJob> => {
    if (booking.status !== "Pending" && booking.status !== "OnHold") return []
    return [
        {
            id: "reject",
            label: words("app.reject"),
            isDanger: true,
            run: { action: "reject", body: { reservationId: booking.id } },
            ask: null,
        },
        {
            id: "confirm",
            label: words("app.confirm"),
            isDanger: false,
            run: null,
            ask: { actionId: "trip.confirm", values: { reservationId: booking.id, confirmationNo: "" } },
        },
    ]
}

const bookingRow = (booking: TripBookingView, words: DeskWords): DeskRow => ({
    id: booking.id,
    title: booking.guest,
    detail: booking.counts,
    status: booking.statusText,
    tone: TONES[booking.status],
    facts: [],
    jobs: [...hotelJobs(booking, words), ...guestJobs(booking, words)],
    note: "",
})

const chatRow = (chat: TripChatView, words: DeskWords): DeskRow => ({
    id: chat.id,
    title: chat.guest,
    detail: chat.preview,
    status: chat.isClosed ? words("app.closed") : "",
    tone: "muted",
    facts: [],
    jobs: [],
    note: "",
})

/** What still waits for the hotel: a new booking, or a cancel it has not answered. */
const isUnprocessed = (booking: TripBookingView): boolean =>
    booking.status === "Pending" || booking.status === "OnHold" || booking.isCancelAsked

/** The tabs of the reservations and which bookings stand on each. */
const TABS = [
    ["all", () => true],
    ["pending", (booking: TripBookingView) => isUnprocessed(booking)],
    ["confirmed", (booking: TripBookingView) => booking.status === "Reserved"],
    ["rejected", (booking: TripBookingView) => booking.status === "Failed"],
] as const

/** What the confirmed bookings of the hotel add up to. */
const figuresOf = (state: TripHotelState, words: DeskWords) => {
    const sales = state.bookings
        .filter((booking) => booking.status === "Reserved")
        .map((booking) => {
            const nights = nightsOf(booking.stay) * booking.stay.rooms
            const room = state.rooms.find((each) => each.roomTypeCode === booking.stay.roomTypeCode)
            return { nights, value: nights * (room?.nightBeforeTax ?? 0) }
        })
    const value = sales.reduce((sum, sale) => sum + sale.value, 0)
    const roomNights = sales.reduce((sum, sale) => sum + sale.nights, 0)
    return {
        revenue: words("money", { value }),
        roomNights,
        dailyRate: words("money", { value: roomNights === 0 ? 0 : Math.round(value / roomNights) }),
        confirmed: sales.length,
    }
}

const viewOf = (state: TripHotelState, words: DeskWords): TripDeskData => {
    const bookings = state.bookings.map((booking) => bookingOf(booking, state, words))
    return {
        hotel: state.property.name,
        hotelId: state.property.hotelCode,
        unprocessed: bookings.filter((booking) => isUnprocessed(booking)).length,
        openChats: state.chats.filter((chat) => !chat.closed).length,
        ...figuresOf(state, words),
        bookings,
        chats: state.chats.map((chat) => chatOf(chat, words)),
        words: Object.fromEntries(APP_WORDS.map((key) => [key, words(`app.${key}`)])),
    }
}

/** The hotel's desk at Trip.com: its reservations by tab, and its chats. */
export const readTripDesk: DeskReader = (state, words): DeskData => {
    const read = tripStateOf(state)
    const data = read ? viewOf(read, words) : null
    const bookings = data?.bookings ?? []
    return {
        state: data ? { vendor: "trip", data } : null,
        title: words("title"),
        organization: data?.hotel ?? "",
        address: "",
        kinds: [
            ...TABS.map(([id, holds]) => ({
                id,
                label: words(`app.${id === "pending" ? "unprocessed" : id}`),
                empty: words("app.noReservations"),
                rows: bookings.filter((booking) => holds(booking)).map((booking) => bookingRow(booking, words)),
            })),
            {
                id: "messages",
                label: words("app.messages"),
                empty: words("app.noMessages"),
                rows: (data?.chats ?? []).map((chat) => chatRow(chat, words)),
            },
        ],
    }
}
