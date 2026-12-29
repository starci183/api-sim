import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingFoot, BookingOff, bookingSay, BookingScreen, BOOKING_UI } from "@/components/branches/BookingScreen"
import type { DeskSkinProps } from "@/modules/types"

type BookingMoreProps = DeskSkinProps

/** The menu: the guest reviews are reached from here. */
export const BookingMore = (props: BookingMoreProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("more")}
                under={props.props.desk.organization}
                foot={<BookingFoot view={props.props} actions={props.on} current="more" />}
                body={
                    <>
                        <button type="button" className={BOOKING_UI.row} onClick={() => props.on.openKind("reviews")}>
                            <b>{say("kinds.reviews")}</b>
                        </button>
                        <BookingOff label={say("performance")} notice={say("notPlayed")} look="row" />
                        <BookingOff label={say("availability")} notice={say("notPlayed")} look="row" />
                        <BookingOff label={say("service")} notice={say("notPlayed")} look="row" />
                    </>
                }
            />
        </Fragment>
    )
}
