import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    bookingData,
    BookingFoot,
    BookingOff,
    bookingSay,
    BookingScreen,
    BOOKING_UI,
} from "@/components/branches/BookingScreen"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"

/** One thing that happened at the property, the newest first. */
interface Notice {
    readonly id: string
    readonly at: string
    readonly day: string
    readonly chip: "bookings" | "cancellations" | "modifications" | "reviews"
    readonly kindId: "bookings" | "reviews"
    readonly reservation: BookingStateReservation
    readonly score?: number
}

const CHIPS = ["bookings", "cancellations", "modifications", "reviews"] as const
const CHIP_OF = { new: "bookings", cancelled: "cancellations", modified: "modifications" } as const
const HEAD_OF = { bookings: "made", cancellations: "cancelled", modifications: "modified", reviews: "reviewed" }

const noticesOf = (data: BookingStateData): ReadonlyArray<Notice> =>
    [
        ...data.reservations.map((reservation): Notice => ({
            id: reservation.id,
            at: reservation.changedAt,
            day: reservation.changedDay,
            chip: CHIP_OF[reservation.status],
            kindId: "bookings",
            reservation,
        })),
        ...data.reviews.flatMap((review): ReadonlyArray<Notice> => {
            const reservation = data.reservations.find((each) => each.id === review.reservationId)
            return reservation === undefined
                ? []
                : [
                      {
                          id: review.id,
                          at: review.createdAt,
                          day: review.createdDay,
                          chip: "reviews",
                          kindId: "reviews",
                          reservation,
                          score: review.score,
                      },
                  ]
        }),
    ].toSorted((left, right) => right.at.localeCompare(left.at))

type CardProps = { readonly notice: Notice; readonly say: DeskWords; readonly onOpen: () => void }

const Card = ({ notice, say, onOpen }: CardProps): ReactElement => {
    const { reservation } = notice
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div data-chip={notice.chip}>
                <div className={BOOKING_UI.day}>{notice.day}</div>
                <button type="button" className={BOOKING_UI.card} onClick={onOpen}>
                    <span className={BOOKING_UI.cardHead} data-chip={notice.chip}>
                        {say(HEAD_OF[notice.chip], { name: reservation.guestName })}
                    </span>
                    {notice.score === undefined ? (
                        <>
                            <span className={BOOKING_UI.line}>
                                <span className={BOOKING_UI.muted}>{say("arrival")}</span>
                                {reservation.arrival}
                            </span>
                            <span className={BOOKING_UI.line}>
                                <span className={BOOKING_UI.muted}>{say("nights")}</span>
                                {reservation.nights}
                            </span>
                            <span className={BOOKING_UI.line}>
                                <span className={BOOKING_UI.muted}>{say("room")}</span>
                                {reservation.room}
                            </span>
                            <span className={BOOKING_UI.total}>
                                {say("total")}: {reservation.total}
                            </span>
                        </>
                    ) : (
                        <span className={BOOKING_UI.line}>{say("score", { score: notice.score })}</span>
                    )}
                </button>
            </div>
        </Fragment>
    )
}

type BookingHomeProps = DeskSkinProps

/** What happened at the property, filtered by the chips. */
export const BookingHome = (props: BookingHomeProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const notices = data === null ? [] : noticesOf(data)
    const open = (notice: Notice): void => {
        props.on.openKind(notice.kindId)
        props.on.openRow(notice.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("home")}
                under={props.props.desk.organization}
                tabs={
                    <div className={BOOKING_UI.tabs}>
                        <span className={BOOKING_UI.tab} aria-current="page">
                            {say("notifications")}
                        </span>
                        <BookingOff label={say("performance")} notice={say("notPlayed")} look="tab" />
                    </div>
                }
                foot={<BookingFoot view={props.props} actions={props.on} current="home" />}
                body={
                    <>
                        <div className={BOOKING_UI.chips}>
                            <BookingOff label={say("filters")} notice={say("notPlayed")} look="chip" />
                            {CHIPS.map((chip) => (
                                <label key={chip} className={BOOKING_UI.chip}>
                                    <input type="checkbox" data-filter={chip} />
                                    {say(`chips.${chip}`)}
                                </label>
                            ))}
                        </div>
                        {notices.length === 0 ? <p className={BOOKING_UI.empty}>{say("empty.home")}</p> : null}
                        {notices.map((notice) => (
                            <Card key={notice.id} notice={notice} say={say} onOpen={() => open(notice)} />
                        ))}
                    </>
                }
            />
        </Fragment>
    )
}
