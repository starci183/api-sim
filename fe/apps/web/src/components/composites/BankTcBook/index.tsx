import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { TC_BOOK } from "./classNames"

/** What the account page is drawn from. */
type BankTcBookProps = { readonly view: BankView; readonly on: BankActions }

/** What one line is drawn from. */
type LineProps = BankTcBookProps & { readonly line: BankLine }

/** The three things the account does. */
const ACTS: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["act_send", "bank/send"],
    ["act_receive", "bank/qr"],
    ["act_manage", "bank/sliders"],
]

/** One transfer: its arrow, who, the words under it and the sum with no currency. */
const Line = (props: LineProps): ReactElement => (
    <li>
        <button
            type="button"
            className={TC_BOOK.line}
            data-in={props.line.isIn}
            onClick={() => props.on.openLine(props.line.code)}
        >
            <span className={TC_BOOK.arrow}>
                <PhoneGlyph name={props.line.isIn ? "bank/incoming" : "bank/outgoing"} />
            </span>
            <b>{props.line.title}</b>
            <span className={TC_BOOK.sum}>
                {props.line.amount.replace(`${props.view.unit} `, "")}
                <BankMoney words={props.view.words.simulated} />
            </span>
            <small>{props.line.content}</small>
        </button>
    </li>
)

/** Techcombank's account page: the balance, what can be done, the history under its days and the statement pill. */
export const BankTcBook = (props: BankTcBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TC_BOOK.page}>
                <div className={TC_BOOK.account}>
                    <small>{view.words.balance}</small>
                    <b>{view.balance}</b>
                    <button type="button" className={TC_BOOK.number} onClick={() => on.act("more")}>
                        {view.words.own.accountNumber}
                        <span>{view.ownNumber}</span>
                        <PhoneGlyph name="bank/copy" />
                    </button>
                </div>
                <div className={TC_BOOK.acts}>
                    {ACTS.map(([name, glyph], place) => (
                        <button
                            key={name}
                            type="button"
                            onClick={() => (place === 0 ? on.act("send") : on.act("more"))}
                        >
                            <PhoneGlyph name={glyph} />
                            {view.words.own[name]}
                        </button>
                    ))}
                </div>
                <button type="button" className={TC_BOOK.title} onClick={() => on.act("more")}>
                    {view.words.own.historyHead}
                    <PhoneGlyph name="bank/search" />
                </button>
                <span className={TC_BOOK.mark}>{view.words.simulated}</span>
                {view.history.length === 0 ? <p>{view.words.noHistory}</p> : null}
                {view.days.map((day) => (
                    <section key={day.date}>
                        <b className={TC_BOOK.day}>{day.date}</b>
                        <ul>
                            {day.lines.map((line) => (
                                <Line key={line.code} view={view} on={on} line={line} />
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
            <button type="button" className={TC_BOOK.statement} onClick={() => on.act("more")}>
                {view.words.own.statement}
            </button>
        </Fragment>
    )
}
