import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BANK_INPUT } from "./classNames"

/** A field with its name over it: what it says, what it holds, how it is typed into and what follows it. */
type BankInputProps = {
    readonly look: keyof typeof BANK_INPUT
    readonly name: string
    readonly value: string
    readonly keys: "numeric" | "none" | "text"
    readonly maxLength?: number
    readonly unit?: string
    readonly onWrite: (value: string) => void
    readonly onReach?: () => void
}

/** One field of the order of a bank app. */
export const BankInput = (props: BankInputProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <label className={BANK_INPUT[props.look]}>
            <small>{props.name}</small>
            <input
                inputMode={props.keys}
                autoComplete="off"
                maxLength={props.maxLength}
                value={props.value}
                onFocus={props.onReach}
                onClick={props.onReach}
                onChange={(event) => props.onWrite(event.target.value)}
            />
            {props.unit === undefined ? null : <span>{props.unit}</span>}
        </label>
    </Fragment>
)
