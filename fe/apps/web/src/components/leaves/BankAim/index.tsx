import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The class of the frame, what it says to a screen reader, the code the camera sees and what a press does. */
type BankAimProps = {
    readonly frame: string
    readonly label: string
    readonly code: ReactNode
    readonly onPress: () => void
}

/** A camera's frame over a code: pressing it reads the code. */
export const BankAim = (props: BankAimProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <button type="button" className={props.frame} aria-label={props.label} onClick={props.onPress}>
            {props.code}
        </button>
    </Fragment>
)
