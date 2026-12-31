import type {
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
    ExpediaDeskData,
    ExpediaReservationView,
    ExpediaReviewView,
    ExpediaStateData,
    ExpediaStateReservation,
    ExpediaStateReview,
    ExpediaTab,
    ExpediaThreadView,
} from "@/modules/types"
import { expediaStateOf } from "@/modules/vendor-state"
import { hotelDay, hotelTime, hotelToday, nightsOf } from "./hotel-date"
import { askerOf, gives, runs } from "./jobs"

const ask = askerOf("expedia")

/** The fixed words of the app; they are Expedia's own, so they are the same in both languages. */
const APP_WORDS = [
    "home",
    "reservations",
    "messages",
    "reviews",
    "more",
    "back",
    "today",
    "arrivals",
    "departures",
    "inHouse",
    "toConfirm",
    "noneToConfirm",
    "waiting",
    "noneWaiting",
    "latestReview",
    "noLatestReview",
    "upcoming",
    "past",
    "cancelled",
    "noUpcoming",
    "noPast",
    "noCancelled",
    "noThreads",
    "noReviews",
    "reservationNo",
    "checkIn",
    "checkOut",
    "guests",
    "total",
    "request",
    "bookedOn",
    "confirmationCode",
    "confirm",
    "markCheckedIn",
    "thread",
    "openThread",
    "noThread",
    "silent",
    "reply",
    "send",
    "yourResponse",
    "writeResponse",
    "postResponse",
    "yes",
    "keep",
    "close",
    "notPlayed",
] as const

/** A job only the guest or Expedia does: the app of the hotel has no button for it, so it stands beside the phone. */
const beside = (job: DeskJob, who: "guest" | "expedia", words: DeskWords): DeskJob => ({
    ...job,
    aside: words(`aside.${who}`),
})

const guestOf = (reservation: ExpediaStateReservation): string =>
    `${reservation.lastName} ${reservation.firstName}`.trim()

const jobsOf = (data: ExpediaStateData, reservation: ExpediaStateReservation, words: DeskWords): Array<DeskJob> => {
    const reservationId = reservation.id
    const body = { reservationId }
    if (reservation.status === "CANCELLED") return []
    const isOver = reservation.checkOutDate <= hotelToday()
    const isReviewed = data.reviews.some((review) => review.reservationId === reservationId)
    return [
        ...(reservation.confirmationCode === null ? [runs("confirm", words("jobs.confirm"), "confirm", body)] : []),
        ...(reservation.checkedInAt === null ? [runs("checkIn", words("jobs.checkIn"), "check-in", body)] : []),
        beside(ask("message", words("jobs.message"), "message", body), "guest", words),
        beside(ask("modify", words("jobs.modify"), "modify", body), "guest", words),
        beside(runs("waiver", words("jobs.waiver"), "request-waiver", body), "guest", words),
        ...(isOver && !isReviewed ? [beside(ask("review", words("jobs.review"), "review", body), "guest", words)] : []),
        beside(gives(runs("cancel", words("jobs.cancel"), "cancel", body)), "guest", words),
    ]
}

/** Whether a booking is cancelled, confirmed by the hotel or only booked. */
const bookingState = (reservation: ExpediaStateReservation): "cancelled" | "confirmed" | "booked" => {
    if (reservation.status === "CANCELLED") return "cancelled"
    return reservation.confirmationCode === null ? "booked" : "confirmed"
}

const reservationRow = (data: ExpediaStateData, reservation: ExpediaStateReservation, words: DeskWords): DeskRow => {
    const state = bookingState(reservation)
    const tone = state === "confirmed" ? "success" : "warning"
    return {
        id: reservation.id,
        title: guestOf(reservation),
        detail: `${hotelDay(reservation.checkInDate, words)} - ${hotelDay(reservation.checkOutDate, words)}`,
        status: words(`status.${state}`),
        tone: state === "cancelled" ? "danger" : tone,
        facts: [],
        jobs: jobsOf(data, reservation, words),
        note: "",
    }
}

const threadRows = (data: ExpediaStateData, words: DeskWords): ReadonlyArray<DeskRow> =>
    data.threads.flatMap((thread) => {
        const reservation = data.reservations.find((each) => each.id === thread.reservationId)
        const last = thread.messages.at(-1)
        if (reservation === undefined) return []
        const reservationId = reservation.id
        // a booking opens its thread with a notice that carries no words: nobody waits for an answer to it
        const isSilent = last === undefined || last.body === ""
        const turn = last?.fromRole === "TRAVELER" ? "waiting" : "replied"
        return [
            {
                id: thread.id,
                title: guestOf(reservation),
                detail: isSilent ? words("silent") : last.body,
                status: words(`status.${isSilent ? "new" : turn}`),
                tone: "info" as const,
                facts: [],
                jobs: [
                    ask("answer", words("jobs.answer"), "message", {
                        reservationId,
                        sender: "property",
                        text: words("replyDraft"),
                    }),
                    beside(ask("message", words("jobs.message"), "message", { reservationId }), "guest", words),
                ],
                note: "",
            },
        ]
    })

const reviewJobs = (review: ExpediaStateReview, words: DeskWords): Array<DeskJob> => {
    const reviewId = review.id
    const expedia = (job: DeskJob): DeskJob => beside(job, "expedia", words)
    if (review.status !== "APPROVED")
        return [expedia(runs("approve", words("jobs.approve"), "approve-review", { reviewId }))]
    if (review.response?.status === "SUBMITTED")
        return [
            expedia(runs("accept", words("jobs.accept"), "moderate-response", { reviewId, decision: "approve" })),
            expedia(gives(runs("reject", words("jobs.reject"), "moderate-response", { reviewId, decision: "reject" }))),
        ]
    if (review.response?.status === "APPROVED") return []
    return [ask("respond", words("jobs.respond"), "respond", { reviewId })]
}

/** The word of a review's state and the colour of its badge. */
interface ReviewState extends Pick<DeskRow, "tone"> {
    readonly id: "pending" | "open" | "submitted" | "answered" | "rejected"
}

/** Where a review stands: waiting for Expedia, waiting for the hotel's answer, or how its answer went. */
const reviewState = (review: ExpediaStateReview): ReviewState => {
    if (review.status !== "APPROVED") return { id: "pending", tone: "warning" }
    if (review.response === null) return { id: "open", tone: "info" }
    if (review.response.status === "SUBMITTED") return { id: "submitted", tone: "warning" }
    return review.response.status === "APPROVED"
        ? { id: "answered", tone: "success" }
        : { id: "rejected", tone: "danger" }
}

const reviewRows = (data: ExpediaStateData, words: DeskWords): ReadonlyArray<DeskRow> =>
    data.reviews.map((review) => {
        const reservation = data.reservations.find((each) => each.id === review.reservationId)
        return {
            id: review.id,
            title: reservation ? guestOf(reservation) : review.id,
            detail: words("reviewLine", { rating: review.rating, title: review.title }),
            status: words(`review.${reviewState(review).id}`),
            tone: reviewState(review).tone,
            facts: [],
            jobs: reviewJobs(review, words),
            note: "",
        }
    })

const tabOf = (reservation: ExpediaStateReservation, today: string): ExpediaTab => {
    if (reservation.status === "CANCELLED") return "cancelled"
    return reservation.checkOutDate < today ? "past" : "upcoming"
}

const reservationView = (
    data: ExpediaStateData,
    reservation: ExpediaStateReservation,
    words: DeskWords,
): ExpediaReservationView => {
    const stay = { checkIn: reservation.checkInDate, checkOut: reservation.checkOutDate }
    const count = nightsOf(stay)
    const row = reservationRow(data, reservation, words)
    return {
        id: reservation.id,
        guest: row.title,
        tab: tabOf(reservation, hotelToday()),
        statusText: words(`app.status.${bookingState(reservation)}`),
        tone: row.tone,
        checkIn: hotelDay(reservation.checkInDate, words),
        checkOut: hotelDay(reservation.checkOutDate, words),
        nights: words("app.nights", { count }),
        guests: words("app.guestCount", { count: reservation.adultCount }),
        total: words("app.money", { value: reservation.nightly * count, currency: reservation.currency }),
        bookedOn: hotelDay(reservation.createdAt, words),
        request: reservation.specialRequest ?? "",
        confirmationCode: reservation.confirmationCode ?? "",
        checkedIn:
            reservation.checkedInAt === null
                ? ""
                : words("app.checkedInAt", { time: hotelTime(reservation.checkedInAt) }),
        threadId: data.threads.find((each) => each.reservationId === reservation.id)?.id ?? "",
    }
}

const threadViews = (data: ExpediaStateData, words: DeskWords): ReadonlyArray<ExpediaThreadView> =>
    data.threads.flatMap((thread) => {
        const reservation = data.reservations.find((each) => each.id === thread.reservationId)
        if (reservation === undefined) return []
        const said = thread.messages.filter((message) => message.body !== "")
        const last = said.at(-1)
        const stay = `${hotelDay(reservation.checkInDate, words)} - ${hotelDay(reservation.checkOutDate, words)}`
        return [
            {
                id: thread.id,
                guest: guestOf(reservation),
                reservationId: reservation.id,
                stay,
                preview: last?.body ?? words("app.silent"),
                time: last === undefined ? "" : hotelTime(last.createdAt),
                isWaiting: last?.fromRole === "TRAVELER",
                lines: said.map((message) => ({
                    id: message.id,
                    side: message.fromRole === "TRAVELER" ? ("guest" as const) : ("property" as const),
                    text: message.body,
                    time: hotelTime(message.createdAt),
                })),
            },
        ]
    })

const reviewViews = (data: ExpediaStateData, words: DeskWords): ReadonlyArray<ExpediaReviewView> =>
    data.reviews
        .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map((review) => {
            const reservation = data.reservations.find((each) => each.id === review.reservationId)
            const stage = reviewState(review)
            return {
                id: review.id,
                guest: reservation ? guestOf(reservation) : review.id,
                stay: reservation
                    ? `${hotelDay(reservation.checkInDate, words)} - ${hotelDay(reservation.checkOutDate, words)}`
                    : "",
                rating: review.rating,
                ratingText: words("app.outOf", { rating: review.rating }),
                title: review.title,
                body: review.body,
                stageText: words(`app.stage.${stage.id}`),
                tone: stage.tone,
                notice: stage.id === "open" ? "" : words(`app.note.${stage.id}`),
                response: review.response?.body ?? "",
            }
        })

const viewOf = (data: ExpediaStateData, words: DeskWords): ExpediaDeskData => {
    const today = hotelToday()
    const reservations = data.reservations.map((each) => reservationView(data, each, words))
    const living = data.reservations.filter((each) => each.status !== "CANCELLED")
    const those = (keep: (each: ExpediaStateReservation) => boolean): ReadonlyArray<ExpediaReservationView> => {
        const ids = new Set(living.filter((each) => keep(each)).map((each) => each.id))
        return reservations.filter((each) => ids.has(each.id))
    }
    return {
        property: data.propertyName,
        propertyId: words("app.propertyId", { id: data.propertyId }),
        today: `${hotelDay(today, words)} ${today.slice(0, 4)}`,
        arriving: those((each) => each.checkInDate === today),
        departing: those((each) => each.checkOutDate === today),
        inHouse: those((each) => each.checkedInAt !== null && each.checkOutDate > today),
        reservations,
        threads: threadViews(data, words),
        reviews: reviewViews(data, words),
        words: Object.fromEntries(APP_WORDS.map((key) => [key, words(`app.${key}`)])),
    }
}

/** The records of an Expedia property: reservations, guest messages and reviews, each with what may be done to it. */
export const readExpediaDesk: DeskReader = (state, words): DeskData => {
    const data = expediaStateOf(state)
    const view = data ? viewOf(data, words) : null
    const kind = (id: string, rows: ReadonlyArray<DeskRow>) => ({
        id,
        label: words(`kinds.${id}`),
        empty: words(`empty.${id}`),
        rows,
    })
    return {
        state: view ? { vendor: "expedia", data: view } : null,
        title: words("title"),
        organization: data?.propertyName ?? "",
        address: data?.propertyAddress ?? "",
        kinds: [
            kind("reservations", data ? data.reservations.map((each) => reservationRow(data, each, words)) : []),
            kind("messages", data ? threadRows(data, words) : []),
            kind("reviews", data ? reviewRows(data, words) : []),
        ],
    }
}
