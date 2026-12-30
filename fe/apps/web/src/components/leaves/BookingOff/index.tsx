import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BOOKING_UI } from "./classNames"

/** Something the app has and the simulation does not play: greyed, and it says so when pressed. */
type BookingOffProps = {
    readonly label: string
    readonly notice: string
    /** Which part of the app it stands in. */
    readonly look?: "tab" | "chip" | "footItem" | "row" | "input" | "icon" | "link"
    /** The glyph it wears, which says what it is where an `icon` shows nothing else. */
    readonly icon?: ReactNode
}

/** A greyed entry with its notice. */
export const BookingOff = (props: BookingOffProps): ReactElement => {
    return (
        <Fragment reason="external: the simulated vendor's app">
            <details className={BOOKING_UI.off}>
                <summary className={props.look === undefined ? undefined : BOOKING_UI[props.look]}>
                    {props.icon}
                    {props.look === "icon" ? null : <span>{props.label}</span>}
                </summary>
                <output className={BOOKING_UI.notice}>{props.notice}</output>
            </details>
        </Fragment>
    )
}
