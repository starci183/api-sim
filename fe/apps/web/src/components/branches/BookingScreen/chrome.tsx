import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BookingGlyphs, type BookingGlyphName } from "@/components/leaves/BookingGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { DeskSkinActions, DeskSkinView } from "@/modules/types"
import { BOOKING_UI } from "./classNames"
import { bookingData, bookingSay } from "./words"
import "./booking-screen.fragment.css"

/** One screen of the app: a bar, what scrolls, a foot and what lies over it. */
interface BookingScreenProps {
    readonly title: string
    readonly under?: string
    readonly left?: ReactNode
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
export const BookingScreen = (props: BookingScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.screen}>
            <header
                className={BOOKING_UI.nav}
                data-look={props.look}
                {...(props.look === "guest" ? { "data-status-bar": "light" } : {})}
                {...(props.isSheet === true ? { "data-status-bar": "dark" } : {})}
            >
                {props.look === "title" ? null : <span className={BOOKING_UI.side}>{props.left}</span>}
                <span className={BOOKING_UI.title}>
                    <b>{props.title}</b>
                    {props.under === undefined ? null : <small>{props.under}</small>}
                </span>
                <span className={BOOKING_UI.side} data-end="true">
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

/** Something the app has and the simulation does not play: greyed, and it says so when pressed. */
type BookingOffProps = {
    readonly label: string
    readonly notice: string
    /** Which part of the app it stands in. */
    readonly look?: "tab" | "chip" | "footItem" | "row" | "input" | "icon" | "link"
    /** The glyph it wears; an `icon` shows nothing else. */
    readonly glyph?: BookingGlyphName
}

/** A greyed entry with its notice. */
export const BookingOff = (props: BookingOffProps): ReactElement => {
    /** A glyph that stands alone says what it is. */
    const named = props.look === "icon" ? { label: props.label } : {}
    return (
        <Fragment reason="external: the simulated vendor's app">
            <details className={BOOKING_UI.off}>
                <summary className={props.look === undefined ? undefined : BOOKING_UI[props.look]}>
                    {props.glyph === undefined ? null : <GlyphSvg drawing={BookingGlyphs[props.glyph]} {...named} />}
                    {props.look === "icon" ? null : <span>{props.label}</span>}
                </summary>
                <output className={BOOKING_UI.notice}>{props.notice}</output>
            </details>
        </Fragment>
    )
}

type BookingBackProps = { readonly label: string; readonly onPress: () => void }

/** The way back in the bar: the chevron and the name of where it leads. */
export const BookingBack = (props: BookingBackProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button type="button" className={BOOKING_UI.back} onClick={props.onPress}>
            <GlyphSvg drawing={BookingGlyphs["booking/back"]} />
            <span>{props.label}</span>
        </button>
    </Fragment>
)

type BookingFootProps = {
    readonly view: DeskSkinView
    readonly actions: DeskSkinActions
    readonly current: "home" | "bookings" | "messages" | "more"
}

/** The five places at the foot of the hotel app; More counts the reviews that wait for an answer. */
export const BookingFoot = (props: BookingFootProps): ReactElement => {
    const say = bookingSay(props.view.desk)
    const waiting =
        bookingData(props.view.desk)?.reviews.filter((each) => each.words !== null && each.reply === null).length ?? 0
    const places = [
        { id: "home", glyph: "booking/home", open: () => props.actions.go("home") },
        { id: "bookings", glyph: "booking/bookings", open: () => props.actions.openKind("bookings") },
        { id: "availability", glyph: "booking/availability", open: null },
        { id: "messages", glyph: "booking/messages", open: () => props.actions.openKind("messages") },
        { id: "more", glyph: "booking/more", open: () => props.actions.go("more") },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <nav className={BOOKING_UI.foot}>
                {places.map(({ id, glyph, open }) =>
                    open === null ? (
                        <BookingOff key={id} label={say(id)} notice={say("notPlayed")} look="footItem" glyph={glyph} />
                    ) : (
                        <button
                            key={id}
                            type="button"
                            className={BOOKING_UI.footItem}
                            aria-current={props.current === id ? "page" : undefined}
                            onClick={open}
                        >
                            <GlyphSvg drawing={BookingGlyphs[glyph]} />
                            <span>{say(id)}</span>
                            {id === "more" && waiting > 0 ? <em className={BOOKING_UI.badge}>{waiting}</em> : null}
                        </button>
                    ),
                )}
            </nav>
        </Fragment>
    )
}
