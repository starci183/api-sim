import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BANK_MONEY } from "./classNames"

/** How often the words repeat in the pattern: enough to cover the tallest block they lie on. */
const REPEATS = 14

/** The words that say the money is not real; the amount and what it is of, or neither where only the pattern is asked for. */
type BankMoneyProps = { readonly words: string; readonly money?: string; readonly label?: string }

/**
 * The block of an amount of the bank app, with pale slanted words woven behind and across its digits and one straight line under
 * them: no cut-out of the number is without the words. Without an amount it is the woven words alone, to lie over a list.
 */
export const BankMoney = (props: BankMoneyProps): ReactElement => {
    const pattern = (
        <Fragment reason="external: a bank app">
            <span className={BANK_MONEY.pattern} aria-hidden="true">
                {Array.from({ length: REPEATS }, (_, at) => (
                    <span key={at}>{`${props.words} · ${props.words} · ${props.words}`}</span>
                ))}
            </span>
        </Fragment>
    )
    return (
        <Fragment reason="external: a bank app">
            {props.money === undefined ? (
                pattern
            ) : (
                <div className={BANK_MONEY.money}>
                    {props.label === undefined ? null : <span className={BANK_MONEY.note}>{props.label}</span>}
                    <strong className={BANK_MONEY.amount}>{props.money}</strong>
                    <span className={BANK_MONEY.line}>{props.words}</span>
                    {pattern}
                </div>
            )}
        </Fragment>
    )
}
