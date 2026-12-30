import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingFoot } from "@/components/branches/BookingFoot"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { bookingData, bookingSay } from "@/modules/i18n"
import type { DeskRow, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type LineProps = { readonly view: DeskSkinProps; readonly row: DeskRow; readonly say: DeskWords }

/** One review of the list: its score square, the headline, who and when. */
const ReviewLine = ({ view, row, say }: LineProps): ReactElement => {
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

type BookingReviewListProps = DeskSkinProps

/** The guest reviews of the property. */
export const BookingReviewList = (props: BookingReviewListProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const { kind } = props.props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={kind.label}
                under={props.props.desk.organization}
                back={{ label: say("more"), onPress: () => props.on.go("more") }}
                foot={<BookingFoot view={props.props} actions={props.on} current="more" />}
                body={
                    <>
                        {kind.rows.length === 0 ? <p className={BOOKING_UI.empty}>{kind.empty}</p> : null}
                        {kind.rows.map((row) => (
                            <ReviewLine key={row.id} view={props} row={row} say={say} />
                        ))}
                    </>
                }
            />
        </Fragment>
    )
}
