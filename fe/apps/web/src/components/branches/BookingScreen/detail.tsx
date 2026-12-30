import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingOff } from "./chrome"
import { BOOKING_UI } from "./classNames"
import { BookingStayScreen, type BookingStayParts } from "./parts"
import { BookingPair } from "./pair"

type BookingDetailProps = BookingStayParts

/** One booking: the stay, the guest and the price in white sections. */
export const BookingDetail = (props: BookingDetailProps): ReactElement => {
    const { view, reservation, say } = props
    const talk = (): void => {
        view.on.openKind("messages")
        view.on.openRow(reservation.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingStayScreen
                of={props}
                right={<BookingOff label={say("share")} notice={say("notPlayed")} look="icon" glyph="booking/share" />}
                body={
                    <>
                        <div className={BOOKING_UI.section}>
                            <b className={BOOKING_UI.heading}>{say("reservation")}</b>
                            <b data-status={reservation.status}>{say(`status.${reservation.status}`)}</b>
                            <BookingPair term={say("arrival")} value={reservation.arrival} />
                            <BookingPair term={say("departure")} value={reservation.departure} />
                            <BookingPair
                                term={say("nights")}
                                value={say("nightCount", { count: reservation.nights })}
                            />
                            <BookingPair term={say("room")} value={reservation.room} />
                            <BookingPair term={say("guests")} value={reservation.guests} />
                            <BookingPair term={say("number")} value={reservation.id} />
                        </div>
                        <div className={BOOKING_UI.section}>
                            <b className={BOOKING_UI.heading}>{say("guest")}</b>
                            <BookingPair term={say("country")} value={reservation.country} />
                            <button type="button" className={BOOKING_UI.button} onClick={talk}>
                                {say("message")}
                            </button>
                            <BookingOff label={say("call")} notice={say("notPlayed")} glyph="booking/call" />
                        </div>
                        <div className={BOOKING_UI.section}>
                            <b className={BOOKING_UI.heading}>{say("price")}</b>
                            <BookingPair term={say("total")} value={reservation.total} />
                            <BookingOff label={say("breakdown")} notice={say("notPlayed")} />
                        </div>
                    </>
                }
            />
        </Fragment>
    )
}
