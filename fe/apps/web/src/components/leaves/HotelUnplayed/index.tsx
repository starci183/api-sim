import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import "./hotel-unplayed.fragment.css"

/** An entry a hotel app has and the simulator does not play. */
interface HotelUnplayedProps {
    /** Its own icon; left out for an entry that is words alone. */
    readonly icon?: ReactElement
    readonly label?: string
    /** What is said when it is pressed. */
    readonly notice: string
}

/** A greyed entry of a vendor's app: pressing it says that the simulator does not have it. */
export const HotelUnplayed = (props: HotelUnplayedProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <details className="hotel-unplayed">
            <summary aria-label={props.label ?? props.notice}>
                {props.icon}
                {props.label}
            </summary>
            <p>{props.notice}</p>
        </details>
    </Fragment>
)
