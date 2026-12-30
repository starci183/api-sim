import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { TC_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankTcLineProps = { readonly view: BankView; readonly on: BankActions; readonly line: BankLine }

/** Techcombank's opened line, a page risen from the foot: the sum, what it was and a link to ask about it. */
export const BankTcLine = (props: BankTcLineProps): ReactElement => {
    const { view, on, line } = props
    return (
        <Fragment reason="external: a bank app">
            <article className={TC_LINE.page}>
                <header className={TC_LINE.sum}>
                    <b>{line.title}</b>
                    <BankMoney money={line.amount} words={view.words.simulated} />
                </header>
                <ul className={TC_LINE.facts}>
                    <li>
                        <small>{view.words.own.accountNumber}</small>
                        {`${line.number} \u00b7 ${line.bank}`}
                    </li>
                    <li>
                        <small>{view.words.content}</small>
                        {line.content}
                    </li>
                    <li>
                        <small>{view.words.reference}</small>
                        {line.code}
                    </li>
                    <li>
                        <small>{view.words.time}</small>
                        {`${line.date} ${line.clock}`}
                    </li>
                </ul>
                <button type="button" className={TC_LINE.trouble} onClick={() => on.act("more")}>
                    {view.words.own.trouble}
                </button>
            </article>
        </Fragment>
    )
}
