import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The class of the row, the mark, its two lines and what a press does. */
type BankEntryRowProps = {
    readonly row: string
    readonly mark: ReactNode
    readonly name: string
    readonly detail: string
    readonly onPress: () => void
}

/** One row of a list of banks or of receivers: the mark, a name and the line under it. */
export const BankEntryRow = (props: BankEntryRowProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <li>
            <button type="button" className={props.row} onClick={props.onPress}>
                {props.mark}
                <b>{props.name}</b>
                <small>{props.detail}</small>
            </button>
        </li>
    </Fragment>
)
