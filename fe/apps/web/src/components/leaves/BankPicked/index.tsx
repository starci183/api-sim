import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The class of the row, whether no bank is picked yet, the mark, the words, what ends the row and what a press does. */
type BankPickedProps = {
    readonly row: string
    readonly isAsking: boolean
    readonly mark: ReactNode
    readonly label: string | undefined
    readonly tail: ReactNode
    readonly onPress: () => void
}

/** The row of an order that says which bank is picked and opens the list of banks. */
export const BankPicked = (props: BankPickedProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <button type="button" className={props.row} data-asking={props.isAsking} onClick={props.onPress}>
            {props.mark}
            <span>{props.label}</span>
            {props.tail}
        </button>
    </Fragment>
)
