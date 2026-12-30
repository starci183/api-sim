import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BookingStateData } from "@/modules/types"
import { BookingOff } from "./chrome"
import { BOOKING_UI } from "./classNames"
import { BookingStayScreen, type BookingStayParts } from "./parts"
import { BookingComposer } from "./composer"
import { BookingThread } from "./thread"

/** The conversation of a stay, out of the property's records. */
interface BookingTalkProps extends BookingStayParts {
    readonly data: BookingStateData
}

/** The conversation with a guest, with the segmented control and the input row. */
export const BookingTalk = (props: BookingTalkProps): ReactElement => {
    const { view, reservation, data, say } = props
    const talk = data.conversations.find((each) => each.reservationId === reservation.id)
    const messages = talk?.messages ?? []
    const details = (): void => {
        view.on.openKind("bookings")
        view.on.openRow(reservation.id)
    }
    const send = (text: string): void => {
        void view.on.submit({ action: "answer-guest", body: { reservationId: reservation.id, text } })
    }
    const off = (label: string, glyph: "booking/plus" | "booking/template"): ReactElement => (
        <BookingOff label={label} notice={say("notPlayed")} look="icon" glyph={glyph} />
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingStayScreen
                of={props}
                right={<BookingOff label={say("call")} notice={say("notPlayed")} look="icon" glyph="booking/call" />}
                tabs={
                    <div className={BOOKING_UI.segment}>
                        <button type="button" onClick={details}>
                            {say("details")}
                        </button>
                        <span aria-current="page">{say("messagesTab")}</span>
                    </div>
                }
                body={
                    <div className={BOOKING_UI.talk}>
                        {messages[0] === undefined ? null : (
                            <p className={BOOKING_UI.stamp}>{`${messages[0].date} · ${messages[0].time}`}</p>
                        )}
                        <BookingThread
                            messages={messages}
                            side="property"
                            moment={view.props.moment}
                            other={reservation.guestName}
                            say={say}
                        />
                    </div>
                }
                foot={
                    <>
                        <div className={BOOKING_UI.done}>
                            <BookingOff label={say("done")} notice={say("notPlayed")} look="link" />
                        </div>
                        <BookingComposer
                            placeholder={say("typeHere")}
                            send={say("send")}
                            isPending={view.props.isPending}
                            before={off(say("attach"), "booking/plus")}
                            after={off(say("templates"), "booking/template")}
                            onSend={send}
                        />
                    </>
                }
            />
        </Fragment>
    )
}
