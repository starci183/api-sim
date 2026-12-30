import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BookingGlyphs, type BookingGlyphName } from "@/components/leaves/BookingGlyphs"
import { BookingOff } from "@/components/leaves/BookingOff"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { BookingStateReservation, DeskSkinProps } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

/** Something of the bar the simulation does not play, shown as its glyph. */
interface BookingBarAction {
    readonly label: string
    readonly notice: string
    readonly glyph: BookingGlyphName
}

type BookingWayBack = { readonly label: string; readonly onPress: () => void }

type BookingScreenStay = { readonly view: DeskSkinProps; readonly reservation: BookingStateReservation }

/** One screen of the app: a bar, what scrolls, a foot and what lies over it. */
interface BookingScreenProps {
    readonly action?: BookingBarAction
    readonly title?: string
    readonly under?: string
    /** The way back in the bar: the chevron and the name of where it leads. */
    readonly back?: BookingWayBack
    /** The stay the screen is about: its bar names the guest over the property and leads back to the list. */
    readonly stay?: BookingScreenStay
    readonly right?: ReactNode
    /** `title` for a screen of the foot, with its large name; `guest` for the guest's blue bar. */
    readonly look?: "title" | "guest"
    readonly tabs?: ReactNode
    readonly body: ReactNode
    readonly foot?: ReactNode
    readonly over?: ReactNode
    /** A white sheet that may cover the guest's blue bar: the status bar over it is dark. */
    readonly isSheet?: boolean
}

/** A screen of the app, with its bar. */
export const BookingScreen = (props: BookingScreenProps): ReactElement => {
    const { stay } = props
    const title = stay?.reservation.guestName ?? props.title
    const under = stay?.view.props.desk.organization ?? props.under
    const back = stay === undefined ? props.back : { label: stay.view.props.kind.label, onPress: stay.view.on.back }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={BOOKING_UI.screen}>
                <header
                    className={BOOKING_UI.nav}
                    data-look={props.look}
                    {...(props.look === "guest" ? { "data-status-bar": "light" } : {})}
                    {...(props.isSheet === true ? { "data-status-bar": "dark" } : {})}
                >
                    {props.look === "title" ? null : (
                        <span className={BOOKING_UI.side}>
                            {back === undefined ? null : (
                                <button type="button" className={BOOKING_UI.back} onClick={back.onPress}>
                                    <GlyphSvg drawing={BookingGlyphs["booking/back"]} />
                                    <span>{back.label}</span>
                                </button>
                            )}
                        </span>
                    )}
                    <span className={BOOKING_UI.title}>
                        <b>{title}</b>
                        {under === undefined ? null : <small>{under}</small>}
                    </span>
                    <span className={BOOKING_UI.side} data-end="true">
                        {props.action === undefined ? null : (
                            <BookingOff
                                label={props.action.label}
                                notice={props.action.notice}
                                look="icon"
                                icon={
                                    <GlyphSvg drawing={BookingGlyphs[props.action.glyph]} label={props.action.label} />
                                }
                            />
                        )}
                        {props.right}
                    </span>
                </header>
                {props.tabs}
                <div className={BOOKING_UI.scroll}>{props.body}</div>
                {props.foot}
                {props.over}
            </div>
        </Fragment>
    )
}
