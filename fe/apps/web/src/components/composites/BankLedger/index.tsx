import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankTab, BankView } from "@/modules/types"
import { BANK_LEDGER } from "./classNames"

/** What the history is drawn from. */
type BankLedgerProps = { readonly view: BankView; readonly on: BankActions }

/** The person's account and the transfers on it, all of them or one way only. */
export const BankLedger = (props: BankLedgerProps): ReactElement => {
    const tabs: ReadonlyArray<readonly [BankTab, string]> = [
        ["all", props.view.words.tabAll],
        ["in", props.view.words.tabIn],
        ["out", props.view.words.tabOut],
    ]
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_LEDGER.account}>
                <b>{props.view.person}</b>
                <span>{`${props.view.words.accountNumber} ${props.view.ownNumber}`}</span>
                <span>{`${props.view.words.balance} ${props.view.isBalanceShown ? props.view.balance : "******"}`}</span>
                <PhoneGlyph name="bank/arrow" />
            </div>
            <span className={BANK_LEDGER.head}>
                <b>{props.view.words.transferHistory}</b>
                <button type="button" onClick={() => props.on.act("more")}>
                    {props.view.words.moreSearch}
                </button>
            </span>
            <div className={BANK_LEDGER.segments}>
                {tabs.map(([tab, name]) => (
                    <button
                        key={tab}
                        type="button"
                        className={BANK_LEDGER.segment}
                        aria-pressed={tab === props.view.tab}
                        onClick={() => props.on.chooseTab(tab)}
                    >
                        {name}
                    </button>
                ))}
            </div>
            <span className={BANK_LEDGER.mark}>{props.view.words.simulated}</span>
            {props.view.history.length === 0 ? <span>{props.view.words.noHistory}</span> : null}
            <ul className={BANK_LEDGER.rows}>
                {props.view.history.map((line) => (
                    <li key={line.code}>
                        <button
                            type="button"
                            className={BANK_LEDGER.row}
                            data-in={line.isIn}
                            onClick={() => props.on.openLine(line.code)}
                        >
                            <span className={BANK_LEDGER.date}>{line.date}</span>
                            <span>{`${line.code} ${line.content}`}</span>
                            <span className={BANK_LEDGER.sum}>
                                {line.amount}
                                <BankMoney words={props.view.words.simulated} />
                            </span>
                            <PhoneGlyph name="bank/chevron" />
                        </button>
                    </li>
                ))}
            </ul>
        </Fragment>
    )
}
