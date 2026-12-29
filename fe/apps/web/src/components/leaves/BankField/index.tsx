import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The class of the row, the name of the field, what it holds, what a keystroke does and what stands at its end. */
type BankFieldProps = {
    readonly row: string
    readonly label: string | undefined
    readonly value: string
    readonly onWrite: (typed: string) => void
    readonly isNumber?: boolean
    readonly trail?: ReactNode
}

/** One field of a bank's order: its name over what is typed, with the field's own buttons at its end. */
export const BankField = (props: BankFieldProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={props.row}>
            <label>
                <small>{props.label}</small>
                <input
                    inputMode={props.isNumber === true ? "numeric" : "text"}
                    autoComplete="off"
                    value={props.value}
                    onChange={(event) => props.onWrite(event.target.value)}
                />
            </label>
            {props.trail}
        </div>
    </Fragment>
)
