import { travelokaStateOf } from "@/modules/vendor-state"
import { hotelDay, hotelToday, nightsOf } from "./hotel-date"
import type {
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
    TravelokaBookingView,
    TravelokaDeskData,
    TravelokaDeskRoom,
    TravelokaHotelState,
} from "@/modules/types"

const NIGHTS_SHOWN = 10

/** The fixed words of the app; they are Traveloka's own, so they are the same in both languages. */
const APP_WORDS = [
    "insights",
    "operations",
    "today",
    "checkIn",
    "checkOut",
    "manage",
    "noCheckIn",
    "noCheckOut",
    "bookings",
    "noBookings",
    "bookingId",
    "guest",
    "room",
    "plan",
    "total",
    "request",
    "bookedOn",
    "status",
    "acknowledgement",
    "partnerRef",
    "note",
    "allotment",
    "roomType",
    "dates",
    "day",
    "available",
    "notForSale",
    "noCheckInShort",
    "noCheckOutShort",
    "noAllotment",
    "save",
    "cancelChanges",
    "back",
    "home",
    "rooms",
] as const

/** What the partner system said, as TERA words it. */
const answerOf = (accepted: boolean | undefined): "none" | "accepted" | "refused" => {
    if (accepted === undefined) return "none"
    return accepted ? "accepted" : "refused"
}

const bookingOf = (
    state: TravelokaHotelState,
    words: DeskWords,
    booking: TravelokaHotelState["bookings"][number],
): TravelokaBookingView => {
    const { stay, accepted, id, providerRef = "" } = booking
    const room = state.rooms.find((each) => each.roomTypeCode === stay.roomTypeCode)
    const nights = nightsOf(stay)
    const plan = room?.ratePlans.find((each) => each.code === stay.ratePlanCode)
    const answer = answerOf(accepted)
    return {
        id,
        reference: words("reference", { id }),
        guest: booking.guestName,
        room: room?.name ?? stay.roomTypeCode,
        plan: plan?.name ?? stay.ratePlanCode,
        status: booking.status,
        statusText: words(booking.status === "Cancel" ? "app.canceled" : "app.confirmed"),
        checkIn: hotelDay(stay.checkIn, words),
        checkOut: hotelDay(stay.checkOut, words),
        bookedOn: hotelDay(booking.createdAt, words),
        request: stay.request,
        total: words("money", { value: (plan?.nightBeforeTax ?? 0) * nights * stay.rooms }),
        acknowledgement: words(`app.${answer}`),
        isAccepted: accepted === true,
        providerRef,
    }
}

/** The nights the partner system pushed for one room, the first of them. */
const roomOf = (
    room: TravelokaHotelState["rooms"][number],
    state: TravelokaHotelState,
    words: DeskWords,
): TravelokaDeskRoom => {
    const rows = state.ari.filter((row) => row.roomTypeCode === room.roomTypeCode)
    const dates = [...new Set(rows.map((row) => row.date))]
        .toSorted((left, right) => left.localeCompare(right))
        .slice(0, NIGHTS_SHOWN)
    return {
        id: room.roomTypeCode,
        name: room.name,
        nights: dates.map((date) => {
            const night = rows.filter((row) => row.date === date)
            const limit = night.find((row) => row.bookingLimit !== null)?.bookingLimit
            return {
                date: hotelDay(date, words),
                available: limit === undefined || limit === null ? "-" : String(limit),
                isClosed: night.some((row) => row.closed),
                noArrival: night.some((row) => row.closedToArrival),
                noDeparture: night.some((row) => row.closedToDeparture),
            }
        }),
    }
}

/** The bookings that still stand and have this day as one end of the stay, as TERA writes them. */
const standingOn = (
    state: TravelokaHotelState,
    words: DeskWords,
    end: "checkIn" | "checkOut",
    today: string,
): ReadonlyArray<TravelokaBookingView> =>
    state.bookings
        .filter((booking) => booking.status !== "Cancel" && booking.stay[end] === today)
        .map((booking) => bookingOf(state, words, booking))

const viewOf = (state: TravelokaHotelState, words: DeskWords): TravelokaDeskData => {
    const today = hotelToday()
    return {
        hotel: state.hotel.name,
        hotelId: state.hotel.hotelCode,
        today: `${hotelDay(today, words)} ${today.slice(0, 4)}`,
        arriving: standingOn(state, words, "checkIn", today),
        leaving: standingOn(state, words, "checkOut", today),
        counts: words("counts", {
            fresh: state.bookings.filter((booking) => booking.status !== "Cancel").length,
            canceled: state.bookings.filter((booking) => booking.status === "Cancel").length,
        }),
        newCount: state.bookings.filter((booking) => booking.status !== "Cancel").length,
        canceledCount: state.bookings.filter((booking) => booking.status === "Cancel").length,
        bookings: state.bookings.map((booking) => bookingOf(state, words, booking)),
        rooms: state.rooms.map((room) => roomOf(room, state, words)),
        words: Object.fromEntries(APP_WORDS.map((key) => [key, words(`app.${key}`)])),
    }
}

/** What the guest still does with a booking; TERA has no button for it, so it stands beside the phone. */
const guestJobs = (booking: TravelokaBookingView, words: DeskWords): ReadonlyArray<DeskJob> => {
    if (booking.status === "Cancel") return []
    return (["change", "cancel"] as const).map((action) => ({
        id: action,
        label: words(`jobs.${action}`),
        aside: words("aside"),
        isDanger: false,
        run: { action, body: { bookingId: booking.id } },
        ask: null,
    }))
}

const rowOf = (id: string, title: string, detail: string, status: string): DeskRow => ({
    id,
    title,
    detail,
    status,
    tone: "muted",
    facts: [],
    jobs: [],
    note: "",
})

/** The hotel's desk at Traveloka: its bookings and the stock of its rooms. Nothing on it answers Traveloka. */
export const readTravelokaDesk: DeskReader = (state, words): DeskData => {
    const read = travelokaStateOf(state)
    const data = read ? viewOf(read, words) : null
    return {
        state: data ? { vendor: "traveloka", data } : null,
        title: words("title"),
        organization: data?.hotel ?? "",
        address: "",
        kinds: [
            {
                id: "bookings",
                label: words("app.bookings"),
                empty: words("app.noBookings"),
                rows: (data?.bookings ?? []).map((booking) => ({
                    ...rowOf(booking.id, booking.guest, booking.checkIn, booking.statusText),
                    jobs: guestJobs(booking, words),
                })),
            },
            {
                id: "rooms",
                label: words("app.rooms"),
                empty: words("app.noAllotment"),
                rows: (data?.rooms ?? []).map((room) => rowOf(room.id, room.name, "", "")),
            },
        ],
    }
}
