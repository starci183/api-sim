import type {
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
    ExpediaStateData,
    ExpediaStateReservation,
    ExpediaStateReview,
} from "@/modules/types"
import { expediaStateOf } from "@/modules/vendor-state"
import { hotelDay, hotelToday } from "./hotel-date"
import { askerOf, gives, runs } from "./jobs"

const ask = askerOf("expedia")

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
        ask("message", words("jobs.message"), "message", body),
        ask("modify", words("jobs.modify"), "modify", body),
        runs("waiver", words("jobs.waiver"), "request-waiver", body),
        ...(isOver && !isReviewed ? [ask("review", words("jobs.review"), "review", body)] : []),
        gives(runs("cancel", words("jobs.cancel"), "cancel", body)),
    ]
}

const reservationRow = (data: ExpediaStateData, reservation: ExpediaStateReservation, words: DeskWords): DeskRow => {
    const isCancelled = reservation.status === "CANCELLED"
    const isConfirmed = reservation.confirmationCode !== null
    const confirmed = isConfirmed ? "confirmed" : "booked"
    const tone = isConfirmed ? "success" : "warning"
    return {
        id: reservation.id,
        title: guestOf(reservation),
        detail: `${hotelDay(reservation.checkInDate, words)} - ${hotelDay(reservation.checkOutDate, words)}`,
        status: words(`status.${isCancelled ? "cancelled" : confirmed}`),
        tone: isCancelled ? "danger" : tone,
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
                    ask("message", words("jobs.message"), "message", { reservationId }),
                ],
                note: "",
            },
        ]
    })

const reviewJobs = (review: ExpediaStateReview, words: DeskWords): Array<DeskJob> => {
    const reviewId = review.id
    if (review.status !== "APPROVED") return [runs("approve", words("jobs.approve"), "approve-review", { reviewId })]
    if (review.response?.status === "SUBMITTED")
        return [
            runs("accept", words("jobs.accept"), "moderate-response", { reviewId, decision: "approve" }),
            gives(runs("reject", words("jobs.reject"), "moderate-response", { reviewId, decision: "reject" })),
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

/** The records of an Expedia property: reservations, guest messages and reviews, each with what may be done to it. */
export const readExpediaDesk: DeskReader = (state, words): DeskData => {
    const data = expediaStateOf(state)
    const kind = (id: string, rows: ReadonlyArray<DeskRow>) => ({
        id,
        label: words(`kinds.${id}`),
        empty: words(`empty.${id}`),
        rows,
    })
    return {
        state: null,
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
