import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankView } from "@/modules/types"
import { TP_BOOK } from "./classNames"

/** What the history is drawn from. */
type BankTpBookProps = { readonly view: BankView; readonly on: BankActions }

/** The history of TPBank: every transfer as a row of the chat list, its day written once over the first of it. */
export const BankTpBook = (props: BankTpBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <ol className={TP_BOOK.page}>
                <li className={TP_BOOK.mark}>{view.words.simulated}</li>
                {view.history.length === 0 ? <li>{view.words.noHistory}</li> : null}
                {view.history.map((line, at) => (
                    <li key={line.code}>
                        {view.history[at - 1]?.date === line.date ? null : <b className={TP_BOOK.day}>{line.date}</b>}
                        <button
                            type="button"
                            className={TP_BOOK.row}
                            data-in={line.isIn}
                            onClick={() => on.openLine(line.code)}
                        >
                            <span className={TP_BOOK.arrow}>
                                <PhoneGlyph name={line.isIn ? "bank/incoming" : "bank/outgoing"} />
                            </span>
                            <b>{line.title}</b>
                            <span className={TP_BOOK.sum}>
                                {line.amount}
                                <BankMoney words={view.words.simulated} />
                            </span>
                            <small>{line.content}</small>
                            <time>{line.clock.slice(0, 5)}</time>
                        </button>
                    </li>
                ))}
            </ol>
        </Fragment>
    )
}
