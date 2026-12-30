import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankLine } from "@/modules/types"
import { BANK_LINES } from "./classNames"

/** The head of the list, its lines, what stands when there is none, and the words that say the money is not real. */
type BankLinesProps = {
    /** The head over the list; left out where the bar of the screen names it already. */
    readonly title?: string
    readonly lines: ReadonlyArray<BankLine>
    readonly empty: string
    readonly words: string
    /** Opens the whole history, where the list is only its newest lines. */
    readonly onOpen?: () => void
    /** What stands instead of an empty list, where a list with nothing in it says too little. */
    readonly banner?: string
}

/** The transfers a person made, with the words that say the money is not real at the head and through the list. */
export const BankLines = (props: BankLinesProps): ReactElement => {
    if (props.lines.length === 0 && props.banner !== undefined)
        return (
            <Fragment reason="external: a bank app">
                <p className={BANK_LINES.banner}>{props.banner}</p>
            </Fragment>
        )
    return (
        <Fragment reason="external: a bank app">
            <section className={BANK_LINES.card}>
                {props.title === undefined ? null : (
                    <button type="button" className={BANK_LINES.opens} onClick={props.onOpen}>
                        {props.title}
                    </button>
                )}
                <span className={BANK_LINES.line}>{props.words}</span>
                {props.lines.length === 0 ? <span className={BANK_LINES.muted}>{props.empty}</span> : null}
                {props.lines.length === 0 ? null : (
                    <ul className={BANK_LINES.rows}>
                        {props.lines.map((each) => (
                            <li key={each.code} className={BANK_LINES.row} data-in={each.isIn}>
                                <PhoneGlyph name="bank/send" />
                                <span>
                                    <b>{each.title}</b>
                                    <small>{each.content}</small>
                                    <small>{each.time}</small>
                                </span>
                                <em>{each.amount}</em>
                            </li>
                        ))}
                        <li aria-hidden="true">
                            <BankMoney words={props.words} />
                        </li>
                    </ul>
                )}
            </section>
        </Fragment>
    )
}
