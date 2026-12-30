import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankDay, BankView } from "@/modules/types"
import { VP_BOOK } from "./classNames"

/** What the history is drawn from. */
type BankVpBookProps = { readonly view: BankView; readonly on: BankActions }

/** What one day of it is drawn from. */
type DayProps = BankVpBookProps & { readonly day: BankDay }

/** One day: its name in grey and a white card for each transfer. */
const Day = (props: DayProps): ReactElement => (
    <section>
        <b className={VP_BOOK.day}>{props.day.date}</b>
        {props.day.lines.map((line) => (
            <button
                key={line.code}
                type="button"
                className={VP_BOOK.line}
                data-in={line.isIn}
                onClick={() => props.on.openLine(line.code)}
            >
                <span className={VP_BOOK.arrow}>
                    <PhoneGlyph name={line.isIn ? "bank/incoming" : "bank/outgoing"} />
                </span>
                <b>{line.title}</b>
                <span className={VP_BOOK.sum}>
                    {line.amount}
                    <BankMoney words={props.view.words.simulated} />
                </span>
                <small>{line.content}</small>
            </button>
        ))}
    </section>
)

/** VPBank's history: the grey search and the lines under their days. */
export const BankVpBook = (props: BankVpBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_BOOK.page}>
                <button type="button" className={VP_BOOK.find} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/search" />
                    {view.words.own.search}
                </button>
                <span className={VP_BOOK.mark}>{view.words.simulated}</span>
                {view.history.length === 0 ? <p>{view.words.noHistory}</p> : null}
                {view.days.map((day) => (
                    <Day key={day.date} view={view} on={on} day={day} />
                ))}
            </div>
        </Fragment>
    )
}
