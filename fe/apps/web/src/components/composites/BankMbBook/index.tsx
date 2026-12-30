import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { MB_BOOK } from "./classNames"

/** What the account page is drawn from. */
type BankMbBookProps = { readonly view: BankView; readonly on: BankActions }

/** What one line of the statement is drawn from. */
type LineProps = BankMbBookProps & { readonly line: BankLine }

/** The three square cards over the statement. */
const CARDS: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["card_transfer", "bank/send"],
    ["card_changes", "bank/bell"],
    ["card_link", "bank/joined"],
]

/** The account itself: its number, what it holds, its nickname and what can be done with it. */
const Account = (props: BankMbBookProps): ReactElement => {
    const { view, on } = props
    return (
        <>
            <button type="button" className={MB_BOOK.number} onClick={() => on.act("more")}>
                <span>{view.ownNumber}</span>
                <PhoneGlyph name="bank/copy" />
            </button>
            <span className={MB_BOOK.balance}>
                <span>
                    <small>{view.words.own.balanceName}</small>
                    <b>{view.balance}</b>
                </span>
                <button type="button" className={MB_BOOK.qr} aria-label={view.words.qr} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/qr" />
                </button>
            </span>
            <button type="button" className={MB_BOOK.nickname} onClick={() => on.act("more")}>
                <b>{view.words.own.nickname}</b>
                <small>{view.words.own.nicknameHelp}</small>
            </button>
            <span className={MB_BOOK.main}>
                {view.words.own.mainName}
                <b>{view.words.own.mainChosen}</b>
            </span>
            <span className={MB_BOOK.cards}>
                {CARDS.map(([name, glyph], place) => (
                    <button key={name} type="button" onClick={() => (place === 0 ? on.openForm() : on.act("more"))}>
                        <PhoneGlyph name={glyph} />
                        {view.words.own[name]}
                    </button>
                ))}
            </span>
        </>
    )
}

/** One line of a day: its arrow, which way the money went, how much, its words and its time. */
const Line = (props: LineProps): ReactElement => (
    <li>
        <button
            type="button"
            className={MB_BOOK.line}
            data-in={props.line.isIn}
            onClick={() => props.on.openLine(props.line.code)}
        >
            <span className={MB_BOOK.arrow}>
                <PhoneGlyph name={props.line.isIn ? "bank/incoming" : "bank/outgoing"} />
            </span>
            <b>{props.view.words.own[props.line.isIn ? "moneyIn" : "moneyOut"]}</b>
            <span className={MB_BOOK.sum}>
                {props.line.amount}
                <BankMoney words={props.view.words.simulated} />
            </span>
            <span className={MB_BOOK.words}>{props.line.content}</span>
            <time>{props.line.clock.slice(0, 5)}</time>
        </button>
    </li>
)

/** MB's account page: the account, the search of a period and the statement under each day. */
export const BankMbBook = (props: BankMbBookProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={MB_BOOK.scroll}>
                <Account view={view} on={on} />
                <b className={MB_BOOK.head}>{view.words.own.queryTitle}</b>
                <span className={MB_BOOK.dates}>
                    {["fromDate", "until"].map((name) => (
                        <button key={name} type="button" onClick={() => on.act("more")}>
                            <small>{view.words.own[name]}</small>
                            {view.today.slice(-10)}
                        </button>
                    ))}
                </span>
                <button type="button" className={MB_BOOK.query} onClick={() => on.act("more")}>
                    {view.words.own.query}
                </button>
                <small className={MB_BOOK.note}>{view.words.own.queryNote}</small>
                <span className={MB_BOOK.mark}>{view.words.simulated}</span>
                {view.history.length === 0 ? <span>{view.words.noHistory}</span> : null}
                {view.days.map((day) => (
                    <section key={day.date}>
                        <b className={MB_BOOK.day}>{day.date}</b>
                        <ul>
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
