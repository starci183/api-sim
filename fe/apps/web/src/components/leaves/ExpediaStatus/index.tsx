import { Fragment, type BadgeTone } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The state of a record and its colour. */
interface ExpediaStatusProps {
    readonly text: string
    readonly tone: BadgeTone
}

/** The pill a reservation or a review wears in the Expedia partner app. */
export const ExpediaStatus = (props: ExpediaStatusProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className="site-exp-desk__pill" data-tone={props.tone}>
            {props.text}
        </span>
    </Fragment>
)
