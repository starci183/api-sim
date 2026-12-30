import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BOOKING_UI } from "./classNames"

/** One line of a booking: its name and its value. */
interface BookingPairProps {
    readonly term: string
    readonly value: string | number
}

/** A name on the left and its value on the right. */
export const BookingPair = (props: BookingPairProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={BOOKING_UI.pair}>
            <span>{props.term}</span>
            <b>{props.value}</b>
        </span>
    </Fragment>
)
