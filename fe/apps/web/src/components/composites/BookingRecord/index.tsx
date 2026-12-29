import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    bookingData,
    BookingGuestSide,
    BookingBack,
    BookingOff,
    bookingSay,
    BookingThread,
    BookingScreen,
    BOOKING_UI,
} from "@/components/branches/BookingScreen"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"

/** One line of a booking: its name and its value. */
type FactProps = { readonly term: string; readonly value: string | number }

type PartProps = {
    readonly view: DeskSkinProps
    readonly reservation: BookingStateReservation
    readonly say: DeskWords
}

const Fact = ({ term, value }: FactProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={BOOKING_UI.line}>
            <span className={BOOKING_UI.muted}>{term}</span>
            {value}
        </span>
    </Fragment>
)

const Booking = ({ view, reservation, say }: PartProps): ReactElement => {
    const talk = (): void => {
        view.on.openKind("messages")
        view.on.openRow(reservation.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={reservation.guestName}
                under={view.props.desk.organization}
                left={<BookingBack label={say("back")} onPress={view.on.back} />}
                body={
                    <>
                        <div className={BOOKING_UI.section}>
                            <span className={BOOKING_UI.cardHead} data-status={reservation.status}>
                                {say(`status.${reservation.status}`)}
                            </span>
                            <Fact term={say("number")} value={reservation.id} />
                            <Fact term={say("arrival")} value={reservation.arrival} />
                            <Fact term={say("departure")} value={reservation.departure} />
                            <Fact term={say("nights")} value={reservation.nights} />
                            <Fact term={say("room")} value={reservation.room} />
                            <Fact term={say("guests")} value={reservation.guests} />
                            <Fact term={say("country")} value={reservation.country} />
                            <span className={BOOKING_UI.total}>
                                {say("total")}: {reservation.total}
                            </span>
                        </div>
                        <div className={BOOKING_UI.section}>
                            <button type="button" className={BOOKING_UI.button} onClick={talk}>
                                {say("message")}
                            </button>
                            <BookingOff label={say("call")} notice={say("notPlayed")} />
                        </div>
                    </>
                }
            />
        </Fragment>
    )
}

type ConversationProps = PartProps & { readonly data: BookingStateData }

const Conversation = ({ view, data, reservation, say }: ConversationProps): ReactElement => {
    const talk = data.conversations.find((each) => each.reservationId === reservation.id)
    const details = (): void => {
        view.on.openKind("bookings")
        view.on.openRow(reservation.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={reservation.guestName}
                under={view.props.desk.organization}
                left={<BookingBack label={say("back")} onPress={view.on.back} />}
                right={<BookingOff label={say("call")} notice={say("notPlayed")} />}
                tabs={
                    <div className={BOOKING_UI.tabs}>
                        <button type="button" className={BOOKING_UI.tab} onClick={details}>
                            {say("details")}
                        </button>
                        <span className={BOOKING_UI.tab} aria-current="page">
                            {say("messages")}
                        </span>
                    </div>
                }
                body={<BookingThread messages={talk?.messages ?? []} side="property" say={say} />}
                foot={
                    <div className={BOOKING_UI.composer}>
                        <BookingOff label={say("done")} notice={say("notPlayed")} />
                        <BookingOff label={say("typeHere")} notice={say("notPlayed")} look="input" />
                    </div>
                }
            />
        </Fragment>
    )
}

type BookingRecordProps = DeskSkinProps

const Review = (props: BookingRecordProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const review = data?.reviews.find((each) => each.id === props.props.row?.id)
    const reservation = data?.reservations.find((each) => each.id === review?.reservationId)
    const words = review?.words
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={props.props.kind.label}
                under={props.props.desk.organization}
                left={<BookingBack label={say("back")} onPress={props.on.back} />}
                body={
                    <>
                        <div className={BOOKING_UI.section}>
                            <span className={BOOKING_UI.score}>{review?.score}</span>
                            <b className={BOOKING_UI.heading}>{say("guestDetails")}</b>
                            <span>{props.props.row?.title}</span>
                            {reservation === undefined ? null : (
                                <span className={BOOKING_UI.muted}>{reservation.room}</span>
                            )}
                        </div>
                        <div className={BOOKING_UI.section}>
                            <b className={BOOKING_UI.heading}>{say("guestComments")}</b>
                            {words ? (
                                <>
                                    <b>{words.headline}</b>
                                    <span>{words.positive}</span>
                                    <span>{words.negative}</span>
                                </>
                            ) : (
                                <span className={BOOKING_UI.muted}>{say("noWords")}</span>
                            )}
                            <BookingOff label={say("scores")} notice={say("notPlayed")} />
                        </div>
                        <div className={BOOKING_UI.section}>
                            {review?.reply ? (
                                <>
                                    <b className={BOOKING_UI.heading}>{say("yourReply")}</b>
                                    <span>{review.reply.text}</span>
                                    <span className={BOOKING_UI.muted}>
                                        {say(review.reply.isApproved ? "published" : "checking")}
                                    </span>
                                </>
                            ) : (
                                <BookingOff label={say("reply")} notice={say("notPlayed")} />
                            )}
                        </div>
                    </>
                }
            />
        </Fragment>
    )
}

/** One booking, one conversation or one review. */
export const BookingRecord = (props: BookingRecordProps): ReactElement => {
    if (props.props.kind.id === "guest") return <BookingGuestSide {...props} />
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const reservation = data?.reservations.find((each) => each.id === props.props.row?.id)
    if (props.props.kind.id === "reviews" || data === null || reservation === undefined) return <Review {...props} />
    const part = { view: props, reservation, say }
    return props.props.kind.id === "messages" ? <Conversation {...part} data={data} /> : <Booking {...part} />
}
