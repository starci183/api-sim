import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { BankSplitTabs } from "@/components/leaves/BankSplitTabs"
import type { BankActions, BankView } from "@/modules/types"
import { ACB_BOOK } from "./classNames"

/** What the history is drawn from. */
type BankAcbBookProps = { readonly view: BankView; readonly on: BankActions }

/** ACB's history: tabs, and a card for each transfer with its time, what it was, how much and its words. */
export const BankAcbBook = (props: BankAcbBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <BankSplitTabs
                tabs={view.tabs}
                chosen={view.tab}
                row={ACB_BOOK.tabs}
                tab={ACB_BOOK.tab}
                onChoose={on.chooseTab}
            />
            <span className={ACB_BOOK.mark}>{view.words.simulated}</span>
            <ul className={ACB_BOOK.list}>
                {view.history.map((line) => (
                    <li key={line.code}>
                        <button
                            type="button"
                            className={ACB_BOOK.line}
                            data-in={line.isIn}
                            onClick={() => on.openLine(line.code)}
                        >
                            <span className={ACB_BOOK.when}>
                                {line.clock === "" ? line.date : `${line.clock} - ${line.date}`}
                            </span>
                            <b className={ACB_BOOK.title}>{view.words.change}</b>
                            <span className={ACB_BOOK.sum}>
                                {line.amount}
                                <BankMoney words={view.words.simulated} />
                            </span>
                            <span>{`${line.code} ${line.content}`}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {view.history.length === 0 ? <span>{view.words.noHistory}</span> : null}
        </Fragment>
    )
}
