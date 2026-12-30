import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { BookingOff } from "@/components/leaves/BookingOff"
import { BookingPair } from "@/components/leaves/BookingPair"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { bookingInitials } from "@/modules/i18n"
import type { BookingStateReservation, BookingStateReview, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type ReviewPartProps = {
    readonly view: DeskSkinProps
    readonly review: BookingStateReview
    readonly reservation: BookingStateReservation
    readonly say: DeskWords
    readonly onReply: (reviewId: string) => void
}

/** One review, and whether its reply screen is up. */
interface BookingReviewProps {
    readonly view: DeskSkinProps
    readonly review: BookingStateReview
    readonly reservation: BookingStateReservation
    readonly say: DeskWords
}

/** The screen where the property writes its reply; it goes to a check before it shows. */
const Reply = ({ view, review, reservation, say, onReply }: ReviewPartProps): ReactElement => {
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("reply")}
                under={reservation.guestName}
                back={{ label: say("back"), onPress: () => onReply("") }}
                body={
                    <form
                        className={BOOKING_UI.section}
                        onSubmit={(event) => {
                            event.preventDefault()
                            const value = new FormData(event.currentTarget).get("text")
                            const text = typeof value === "string" ? value.trim() : ""
                            if (text === "") return
                            onReply("")
                            void view.on.submit({ action: "answer-review", body: { reviewId: review.id, text } })
                        }}
                    >
                        <textarea
                            className={BOOKING_UI.input}
                            name="text"
                            rows={6}
                            aria-label={say("yourReply")}
                            placeholder={say("replyHint")}
                            required
                        />
                        <span className={BOOKING_UI.muted}>{say("replyChecked")}</span>
                        <button type="submit" className={BOOKING_UI.button} disabled={view.props.isPending}>
                            {say("sendReply")}
                        </button>
                    </form>
                }
            />
        </Fragment>
    )
}

type ScoreCardProps = { readonly review: BookingStateReview; readonly say: DeskWords }

/** The bordered card of the score. */
const ScoreCard = ({ review, say }: ScoreCardProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.scoreCard}>
            <b className={BOOKING_UI.heading}>{say("reviewScore")}</b>
            <span className={BOOKING_UI.reviewRow}>
                <span className={BOOKING_UI.score}>{review.scoreText}</span>
                <span className={BOOKING_UI.grow}>
                    <b>{say(`words.${review.word}`)}</b>
                    <small>{review.createdDay}</small>
                </span>
            </span>
            <BookingOff label={say("scores")} notice={say("notPlayed")} />
        </div>
    </Fragment>
)

/** One guest review with the property's reply. */
export const BookingReview = (props: BookingReviewProps): ReactElement => {
    const { view, review, reservation, say } = props
    const replying = view.props.kept.replying ?? ""
    const onReply = (reviewId: string): void => view.on.keep("replying", reviewId)
    const { words } = review
    const details = (): void => {
        view.on.openKind("bookings")
        view.on.openRow(reservation.id)
    }
    if (replying === review.id && review.reply === null)
        return <Reply view={view} review={review} reservation={reservation} say={say} onReply={onReply} />
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={view.props.kind.label}
                under={view.props.desk.organization}
                back={{ label: say("back"), onPress: view.on.back }}
                body={
                    <>
                        <ScoreCard review={review} say={say} />
                        <div className={BOOKING_UI.section}>
                            <b className={BOOKING_UI.heading}>{say("guestDetails")}</b>
                            <span className={BOOKING_UI.reviewRow}>
                                <PhoneFace initials={bookingInitials(reservation.guestName)} size={32} />
                                <b>{reservation.guestName}</b>
                            </span>
                            <BookingPair term={say("country")} value={reservation.country} />
                            <BookingPair term={say("number")} value={reservation.id} />
                            <button type="button" className={BOOKING_UI.link} onClick={details}>
                                {say("viewReservation")}
                            </button>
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
                        </div>
                        {review.reply === null && words !== null ? (
                            <div className={BOOKING_UI.section}>
                                <button type="button" className={BOOKING_UI.button} onClick={() => onReply(review.id)}>
                                    {say("reply")}
                                </button>
                            </div>
                        ) : null}
                        {review.reply === null ? null : (
                            <div className={BOOKING_UI.section}>
                                <b className={BOOKING_UI.heading}>{say("yourReply")}</b>
                                <span>{review.reply.text}</span>
                                <span className={BOOKING_UI.muted}>
                                    {say(review.reply.isApproved ? "published" : "checking")}
                                </span>
                            </div>
                        )}
                    </>
                }
            />
        </Fragment>
    )
}
