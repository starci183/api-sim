import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { BANK_TABBED } from "./classNames"

/** What the account page is drawn from. */
type BankTabbedProps = { readonly view: BankView; readonly on: BankActions }

/** What one day's card is drawn from. */
type DayProps = BankTabbedProps & { readonly lines: ReadonlyArray<BankLine> }

/** The transfers of one day, under its date. */
const Day = (props: DayProps): ReactElement => (
    <>
        <span className={BANK_TABBED.day}>{props.lines[0]?.date}</span>
        <ul className={BANK_TABBED.card}>
            {props.lines.map((line) => (
                <li key={line.code}>
                    <button
                        type="button"
                        className={BANK_TABBED.row}
                        data-in={line.isIn}
                        onClick={() => props.on.openLine(line.code)}
                    >
                        <span>{`${line.content} ${line.code}`}</span>
                        <span className={BANK_TABBED.sum}>
                            <b>{line.amount}</b>
                            <small>{line.after}</small>
                            <BankMoney words={props.view.words.simulated} />
                        </span>
                        <PhoneGlyph name="bank/chevron" />
                    </button>
                </li>
            ))}
        </ul>
    </>
)

/** The payment account: its tabs, its card, and what moved on it day by day. */
export const BankTabbed = (props: BankTabbedProps): ReactElement => {
    const days = [...new Set(props.view.history.map((line) => line.date))]
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_TABBED.tabs}>
                {[props.view.words.tabFunctions, props.view.words.tabHistoryShort, props.view.words.tabInfo].map(
                    (name, at) => (
                        <button
                            key={name}
                            type="button"
                            className={BANK_TABBED.tab}
                            aria-pressed={at === 1}
                            onClick={() => (at === 1 ? undefined : props.on.act("more"))}
                        >
                            {name}
                        </button>
                    ),
                )}
            </div>
            <div className={BANK_TABBED.account}>
                <span>
                    {props.view.ownNumber}
                    <PhoneGlyph name="bank/copy" />
                </span>
                <small>{props.view.words.balance}</small>
                <button
                    type="button"
                    className={BANK_TABBED.money}
                    aria-label={props.view.words.showBalance}
                    onClick={props.on.toggleBalance}
                >
                    {props.view.isBalanceShown ? props.view.balance : "*** *** *** VND"}
                    <PhoneGlyph name="bank/eye" />
                </button>
            </div>
            <b className={BANK_TABBED.title}>{props.view.words.recentDeals}</b>
            <div className={BANK_TABBED.chips}>
                {[props.view.words.twoWeeks, props.view.words.oneMonth].map((name, at) => (
                    <button
                        key={name}
                        type="button"
                        className={BANK_TABBED.chip}
                        aria-pressed={at === 0}
                        // only the first period is played
                        onClick={at === 0 ? undefined : () => props.on.act("more")}
                    >
                        {name}
                    </button>
                ))}
                <button type="button" className={BANK_TABBED.chip} onClick={() => props.on.act("more")}>
                    <PhoneGlyph name="bank/funnel" />
                    {props.view.words.custom}
                </button>
            </div>
            <span className={BANK_TABBED.mark}>{props.view.words.simulated}</span>
            {days.length === 0 ? <span>{props.view.words.noHistory}</span> : null}
            {days.map((day) => (
                <Day
                    key={day}
                    view={props.view}
                    on={props.on}
                    lines={props.view.history.filter((line) => line.date === day)}
                />
            ))}
        </Fragment>
    )
}
