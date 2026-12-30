import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { DeskRow, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"
import { bookingData } from "./words"

type LineProps = { readonly view: DeskSkinProps; readonly row: DeskRow }

type ReviewLineProps = LineProps & { readonly say: DeskWords }

/** One conversation of the list: who, when, the last words, where. */
const ConversationLine = ({ view, row }: LineProps): ReactElement => {
    const data = bookingData(view.props.desk)
    const last = data?.conversations.find((each) => each.reservationId === row.id)?.messages.at(-1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className={BOOKING_UI.row}
                data-enter={view.props.newRowIds.includes(row.id)}
                data-answered={last?.from !== "guest"}
                onClick={() => view.on.openRow(row.id)}
            >
                <span className={BOOKING_UI.grow}>
                    <span className={BOOKING_UI.pair}>
                        <b>{row.title}</b>
                        <small>{last?.date}</small>
                    </span>
                    <span>{row.detail}</span>
                    <small>{view.props.desk.organization}</small>
                </span>
            </button>
        </Fragment>
    )
}

/** One review of the list: its score square, the headline, who and when. */
const ReviewLine = ({ view, row, say }: ReviewLineProps): ReactElement => {
    const review = bookingData(view.props.desk)?.reviews.find((each) => each.id === row.id)
    const answered = review?.reply?.isApproved === true ? "published" : "checking"
    const state = review?.reply ? say(answered) : ""
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button type="button" className={BOOKING_UI.row} onClick={() => view.on.openRow(row.id)}>
                <span className={BOOKING_UI.score}>{row.status}</span>
                <span className={BOOKING_UI.grow}>
                    <b>{review?.words?.headline ?? say("noWords")}</b>
                    <span>{row.title}</span>
                    <small>
                        {review?.createdDay}
                        {state === "" ? "" : ` · ${state}`}
                    </small>
                </span>
                <GlyphSvg drawing={BookingGlyphs["booking/forward"]} />
            </button>
        </Fragment>
    )
}

/** A list of the app: the screen it is on and the words. */
interface BookingRowsProps {
    readonly view: DeskSkinProps
    readonly say: DeskWords
}

/** The conversations of a property. */
type BookingConversationsProps = BookingRowsProps

/** The guest reviews of a property. */
type BookingReviewsProps = BookingRowsProps

/** The conversations with guests, and the switch that keeps the unanswered ones. */
export const BookingConversations = (props: BookingConversationsProps): ReactElement => {
    const talks = bookingData(props.view.props.desk)?.conversations ?? []
    const spoken = new Set(talks.filter((each) => each.messages.length > 0).map((each) => each.reservationId))
    /** The list holds the conversations somebody has written in; the others open from their booking. */
    const written = props.view.props.kind.rows.filter((row) => spoken.has(row.id))
    return (
        <Fragment reason="external: the simulated vendor's app">
            <label className={BOOKING_UI.toggle}>
                {props.say("unanswered")}
                <input type="checkbox" role="switch" className={BOOKING_UI.switch} data-filter="unanswered" />
            </label>
            {written.length === 0 ? <p className={BOOKING_UI.empty}>{props.view.props.kind.empty}</p> : null}
            {written.map((row) => (
                <ConversationLine key={row.id} view={props.view} row={row} />
            ))}
        </Fragment>
    )
}

/** The guest reviews of the property. */
export const BookingReviews = (props: BookingReviewsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        {props.view.props.kind.rows.length === 0 ? (
            <p className={BOOKING_UI.empty}>{props.view.props.kind.empty}</p>
        ) : null}
        {props.view.props.kind.rows.map((row) => (
            <ReviewLine key={row.id} view={props.view} row={row} say={props.say} />
        ))}
    </Fragment>
)
