import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { BankSplitTabs } from "@/components/leaves/BankSplitTabs"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { BIDV_BOOK } from "./classNames"

/** What the history is drawn from. */
type BankBidvBookProps = { readonly view: BankView; readonly on: BankActions }

/** One line, and what it is drawn from. */
type LineProps = BankBidvBookProps & { readonly line: BankLine }

/** One line of the list: what it was and how much, then its code and its time. */
const Line = (props: LineProps): ReactElement => (
    <li>
        <button
            type="button"
            className={BIDV_BOOK.line}
            data-in={props.line.isIn}
            onClick={() => props.on.openLine(props.line.code)}
        >
            <span className={BIDV_BOOK.title}>{props.line.content}</span>
            <span className={BIDV_BOOK.sum}>
                {props.line.amount}
                <BankMoney words={props.view.words.simulated} />
            </span>
            <small>{`${props.view.words.own.txCode} ${props.line.code}`}</small>
            <small>{props.line.clock}</small>
        </button>
    </li>
)

/** BIDV's history: a tall sheet with its title, a search, three tabs, and a white card for each day. */
export const BankBidvBook = (props: BankBidvBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={BIDV_BOOK.sheet}>
                <span className={BIDV_BOOK.head}>
                    <b>{view.words.own.bookTitle}</b>
                    <button type="button" onClick={() => on.act("more")}>
                        {view.words.own.filter}
                    </button>
                    <button type="button" aria-label={view.words.back} onClick={on.back}>
                        <PhoneGlyph name="bank/close" />
                    </button>
                </span>
                <button type="button" className={BIDV_BOOK.search} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/search" />
                    {view.words.search}
                </button>
                <BankSplitTabs
                    tabs={view.tabs}
                    chosen={view.tab}
                    row={BIDV_BOOK.tabs}
                    tab={BIDV_BOOK.tab}
                    onChoose={on.chooseTab}
                />
                <span className={BIDV_BOOK.mark}>{view.words.simulated}</span>
                {view.history.length === 0 ? <span>{view.words.noHistory}</span> : null}
                {view.days.map((day) => (
                    <section key={day.date}>
                        <b className={BIDV_BOOK.day}>{day.date}</b>
                        <ul className={BIDV_BOOK.card}>
                            {day.lines.map((line) => (
                                <Line key={line.code} view={view} on={on} line={line} />
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </Fragment>
    )
}
