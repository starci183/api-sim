import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BOOKING_UI } from "./classNames"
import { bookingSay } from "./words"
import type { DeskSkinActions, DeskSkinView } from "@/modules/types"
import "./booking-screen.fragment.css"

/** One screen of the app: a blue bar, what scrolls, a foot and what lies over it. */
interface BookingScreenProps {
    readonly title: string
    readonly under?: string
    readonly left?: ReactNode
    readonly right?: ReactNode
    readonly tabs?: ReactNode
    readonly body: ReactNode
    readonly foot?: ReactNode
    readonly over?: ReactNode
}

/** A screen of the app, with its bar. */
export const BookingScreen = (props: BookingScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.screen}>
            <header className={BOOKING_UI.nav}>
                <span className={BOOKING_UI.side}>{props.left}</span>
                <span className={BOOKING_UI.title}>
                    <b>{props.title}</b>
                    {props.under === undefined ? null : <small>{props.under}</small>}
                </span>
                <span className={BOOKING_UI.side}>{props.right}</span>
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
    readonly look?: "tab" | "chip" | "footItem" | "row" | "input"
}

/** A greyed entry with its notice. */
export const BookingOff = (props: BookingOffProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <details className={BOOKING_UI.off}>
            <summary className={props.look === undefined ? undefined : BOOKING_UI[props.look]}>{props.label}</summary>
            <output className={BOOKING_UI.notice}>{props.notice}</output>
        </details>
    </Fragment>
)

type BookingBackProps = { readonly label: string; readonly onPress: () => void }

/** The way back in the bar. */
export const BookingBack = (props: BookingBackProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button type="button" onClick={props.onPress}>
            {props.label}
        </button>
    </Fragment>
)

type BookingFootProps = {
    readonly view: DeskSkinView
    readonly actions: DeskSkinActions
    readonly current: "home" | "bookings" | "messages" | "more"
}

/** The five places at the foot of the hotel app. */
export const BookingFoot = (props: BookingFootProps): ReactElement => {
    const say = bookingSay(props.view.desk)
    const places = [
        { id: "home", open: () => props.actions.go("home") },
        { id: "bookings", open: () => props.actions.openKind("bookings") },
        { id: "availability", open: null },
        { id: "messages", open: () => props.actions.openKind("messages") },
        { id: "more", open: () => props.actions.go("more") },
    ]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <nav className={BOOKING_UI.foot}>
                {places.map(({ id, open }) =>
                    open === null ? (
                        <BookingOff key={id} label={say(id)} notice={say("notPlayed")} look="footItem" />
                    ) : (
                        <button
                            key={id}
                            type="button"
                            className={BOOKING_UI.footItem}
                            aria-current={props.current === id ? "page" : undefined}
                            onClick={open}
                        >
                            {say(id)}
                        </button>
                    ),
                )}
            </nav>
        </Fragment>
    )
}
