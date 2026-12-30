import type {
    BookingProperty,
    BookingRawMessage,
    BookingRawReservation,
    BookingStateData,
    BookingStateMessage,
    BookingStateReservation,
    BookingStateStatus,
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
    SimulationActionBody,
} from "@/modules/types"
import { bookingStateOf } from "@/modules/vendor-state"
import type { BadgeTone } from "@starci/grammar/common"
import { createFormatter } from "next-intl"

const DAY = 86_400_000
const CENTS = 100
const SCORE = "8"

/** The app is written in English wherever the site is read from. */
const FORMAT = createFormatter({ locale: "en-US", timeZone: "Asia/Ho_Chi_Minh" })

const TONES: Readonly<Record<BookingStateStatus, BadgeTone>> = {
    new: "success",
    modified: "warning",
    cancelled: "danger",
}

const day = (value: string): string =>
    FORMAT.dateTime(new Date(value), { weekday: "short", day: "numeric", month: "short", year: "numeric" })

const shortDay = (value: string): string => FORMAT.dateTime(new Date(value), { day: "numeric", month: "short" })

const reservationOf = (raw: BookingRawReservation): BookingStateReservation => {
    const { arrival, departure, nightly } = raw.room
    const nights = Math.round((Date.parse(departure) - Date.parse(arrival)) / DAY)
    return {
        id: raw.id,
        profileId: raw.profileId,
        changedAt: raw.changedAt,
        changedDay: day(raw.changedAt),
        status: raw.status,
        guestName: `${raw.guest.givenName} ${raw.guest.surname}`.trim(),
        country: raw.guest.countryCode.toUpperCase(),
        room: raw.room.name,
        guests: raw.room.guests,
        nights,
        arrival: day(arrival),
        departure: day(departure),
        stay: `${shortDay(arrival)} - ${shortDay(departure)}`,
        arrivalDay: arrival.slice(0, 10),
        departureDay: departure.slice(0, 10),
        arrivalLong: FORMAT.dateTime(new Date(arrival), {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        }),
        range: `${shortDay(arrival)} - ${shortDay(departure)}, ${departure.slice(0, 4)}`,
        total: FORMAT.number((nightly * nights) / CENTS, {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0,
            currencyDisplay: "code",
        }),
    }
}

const messageOf = (raw: BookingRawMessage): BookingStateMessage => ({
    id: raw.id,
    from: raw.from,
    text: raw.text,
    time: FORMAT.dateTime(new Date(raw.at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    date: shortDay(raw.at),
    at: raw.at,
    isRedacted: raw.isRedacted,
})

/** The word the app puts on a score out of ten. */
const wordOf = (score: number): "awesome" | "good" | "fair" => {
    if (score >= 9) return "awesome"
    return score >= 7 ? "good" : "fair"
}

const dataOf = (raw: BookingProperty): BookingStateData => ({
    reservations: raw.reservations.map((each) => reservationOf(each)),
    conversations: raw.conversations.map((each) => ({
        reservationId: each.reservationId,
        messages: each.messages.map((message) => messageOf(message)),
    })),
    reviews: raw.reviews.map((each) => ({
        id: each.id,
        reservationId: each.reservationId,
        createdAt: each.createdAt,
        createdDay: day(each.createdAt),
        score: each.score,
        scoreText: FORMAT.number(each.score, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        word: wordOf(each.score),
        words: each.content,
        reply: each.reply,
    })),
})

const run = (id: string, words: DeskWords, who: string, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label: words(`jobs.${id}`),
    aside: words(`who.${who}`),
    isDanger: false,
    run: { action, body },
    ask: null,
})

const ask = (id: string, words: DeskWords, action: string, values: Readonly<Record<string, string>>): DeskJob => ({
    id,
    label: words(`jobs.${id}`),
    aside: words("who.guest"),
    isDanger: false,
    run: null,
    ask: { actionId: `booking.${action}`, values },
})

/** What the guest of a stay can still do: the hotel app has no button for any of it, so it stands beside the phone. */
const guestJobs = (
    data: BookingStateData,
    reservation: BookingStateReservation,
    words: DeskWords,
): ReadonlyArray<DeskJob> => {
    const reservationId = reservation.id
    const nights = String(reservation.nights)
    const stay =
        reservation.status === "cancelled"
            ? []
            : [
                  ask("change", words, "change", { reservationId, nights }),
                  { ...run("cancel", words, "guest", "cancel", { reservationId }), isDanger: true },
              ]
    const review = data.reviews.some((each) => each.reservationId === reservationId)
        ? []
        : [ask("review", words, "reviews", { reservationId, score: SCORE })]
    return [...stay, ...review]
}

const reservationRow = (data: BookingStateData, reservation: BookingStateReservation, words: DeskWords): DeskRow => {
    return {
        id: reservation.id,
        title: reservation.guestName,
        detail: `${reservation.stay} · ${reservation.room}`,
        status: words(`status.${reservation.status}`),
        tone: TONES[reservation.status],
        facts: [],
        jobs: guestJobs(data, reservation, words),
        note: "",
    }
}

/** The conversations that somebody has written in, the newest last word first. */
const conversationRows = (raw: BookingProperty, data: BookingStateData, words: DeskWords): ReadonlyArray<DeskRow> =>
    raw.conversations
        .flatMap((conversation) => {
            const reservation = data.reservations.find((each) => each.id === conversation.reservationId)
            const last = conversation.messages.at(-1)
            return reservation === undefined ? [] : [{ conversation, reservation, last }]
        })
        .toSorted((left, right) => (right.last?.at ?? "").localeCompare(left.last?.at ?? ""))
        .map(({ reservation, last }) => ({
            ...reservationRow(data, reservation, words),
            detail: last?.text ?? "",
        }))

const reviewRows = (data: BookingStateData, words: DeskWords): ReadonlyArray<DeskRow> =>
    data.reviews.toReversed().map((review) => {
        const reservation = data.reservations.find((each) => each.id === review.reservationId)
        const waits = review.reply !== null && !review.reply.isApproved
        return {
            id: review.id,
            title: reservation?.guestName ?? review.id,
            detail: review.words?.headline ?? "",
            status: String(review.score),
            tone: "info" as const,
            facts: [],
            jobs: waits ? [run("approve", words, "booking", "approve-reply", { reviewId: review.id })] : [],
            note: "",
        }
    })

/**
 * The hotel app of Booking.com: conversations, reservations and reviews. The conversations are first, so that a page of the
 * skin that stands before any kind is chosen can open one.
 */
export const readBookingDesk: DeskReader = (state, words): DeskData => {
    const raw = bookingStateOf(state)
    const data = raw === undefined ? undefined : dataOf(raw)
    const kind = (id: string, rows: ReadonlyArray<DeskRow>) => ({
        id,
        label: words(`kinds.${id}`),
        empty: words(`empty.${id}`),
        rows,
    })
    const newest = (data?.reservations ?? []).toReversed()
    return {
        state: data ? { vendor: "booking", data, say: words } : null,
        title: words("title"),
        organization: raw?.propertyName ?? "",
        address: "",
        kinds: [
            kind("messages", raw && data ? conversationRows(raw, data, words) : []),
            kind("bookings", data ? newest.map((each) => reservationRow(data, each, words)) : []),
            kind("reviews", data ? reviewRows(data, words) : []),
            // the guest's own side opens a stay by itself, so that the hotel app's record never stands in for it
            kind("guest", data ? newest.map((each) => reservationRow(data, each, words)) : []),
        ],
    }
}
