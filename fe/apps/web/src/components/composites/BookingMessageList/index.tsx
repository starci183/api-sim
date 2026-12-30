import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingFoot } from "@/components/branches/BookingFoot"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { BookingOff } from "@/components/leaves/BookingOff"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { bookingData, bookingSay } from "@/modules/i18n"
import type { DeskRow, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type LineProps = { readonly view: DeskSkinProps; readonly row: DeskRow }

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

type TalksProps = { readonly view: DeskSkinProps; readonly say: DeskWords }

/** The conversations with guests, and the switch that keeps the unanswered ones. */
const Talks = (props: TalksProps): ReactElement => {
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

type GuestsProps = { readonly say: DeskWords }

/** The two kinds of conversation; only the guest's is played. */
const Guests = ({ say }: GuestsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.tabs}>
            <span className={BOOKING_UI.tab} aria-current="page">
                {say("guestTab")}
            </span>
            <BookingOff label={say("service")} notice={say("notPlayed")} look="tab" />
        </div>
    </Fragment>
)

type BookingMessageListProps = DeskSkinProps

/** The Messages screen of the property. */
export const BookingMessageList = (props: BookingMessageListProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={props.props.kind.label}
                right={
                    <BookingOff
                        label={say("search")}
                        notice={say("notPlayed")}
                        look="icon"
                        icon={<GlyphSvg drawing={BookingGlyphs["booking/search"]} label={say("search")} />}
                    />
                }
                tabs={<Guests say={say} />}
                foot={<BookingFoot view={props.props} actions={props.on} current="messages" />}
                body={<Talks view={props} say={say} />}
            />
        </Fragment>
    )
}
