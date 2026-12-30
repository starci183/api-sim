import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import { BankLogo } from "@/components/leaves/BankLogo"
import type { BankActions, BankListedPayee, BankView } from "@/modules/types"
import { TP_LIST } from "./classNames"

/** What the list is drawn from. */
type BankTpListProps = { readonly view: BankView; readonly on: BankActions }

/** The doors of the header: the word, the glyph and, for a new receiver, the bank it starts with. */
const DOORS: ReadonlyArray<readonly [string, PhoneGlyphName, string | null]> = [
    ["pill_same", "bank/user", "tpbank"],
    ["pill_other", "bank/bank", ""],
    ["pill_mine", "bank/wallet", null],
    ["pill_paste", "bank/copy", null],
]

/** The purple head: back, the way to the plain form, the title and the four doors. */
const Head = (props: BankTpListProps): ReactElement => {
    const { view, on } = props
    const enter = (bank: string): void => {
        on.pickBank(bank)
        on.writeNumber("")
        on.openForm()
    }
    return (
        <header className={TP_LIST.head}>
            <span className={TP_LIST.bar}>
                <button type="button" aria-label={view.words.back} onClick={on.back}>
                    <PhoneGlyph name="bank/back" />
                </button>
                <button type="button" className={TP_LIST.swap} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/joined" />
                    {view.words.own.classic}
                </button>
            </span>
            <b className={TP_LIST.title}>{view.words.own.chatTitle}</b>
            {DOORS.map(([name, glyph, bank]) => (
                <button
                    key={name}
                    type="button"
                    className={TP_LIST.pill}
                    onClick={() => (bank === null ? on.act("more") : enter(bank))}
                >
                    <PhoneGlyph name={glyph} />
                    <span>{view.words.own[name]}</span>
                    <PhoneGlyph name="bank/chevron" />
                </button>
            ))}
        </header>
    )
}

/** One saved receiver: the mark of their bank, their name, who they are and what was sent them last. */
type RowProps = BankTpListProps & { readonly payee: BankListedPayee }

const Row = (props: RowProps): ReactElement => {
    const { view, on, payee } = props
    const last = view.history.find((line) => line.number === payee.number && !line.isIn)
    return (
        <button type="button" className={TP_LIST.row} onClick={() => on.choose(payee.id)}>
            <BankLogo logo={payee.logo} statics={view.statics} part="list" height={20} place={TP_LIST.mark} />
            <b>{payee.holder}</b>
            <time>{last === undefined ? "" : last.clock.slice(0, 5)}</time>
            <small>{`${payee.holder} - ${payee.bank.toUpperCase()}`}</small>
            <small>{last === undefined ? payee.number : `${last.amount} - ${last.content}`}</small>
        </button>
    )
}

/** The ChatPay entry of TPBank: the doors over a white sheet of the people money was sent to. */
export const BankTpList = (props: BankTpListProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TP_LIST.page}>
                <Head view={view} on={on} />
                <div className={TP_LIST.sheet}>
                    <button type="button" className={TP_LIST.find} onClick={() => on.act("more")}>
                        <PhoneGlyph name="bank/search" />
                        {view.words.own.findSaved}
                    </button>
                    <span className={TP_LIST.chips}>
                        <button type="button" aria-pressed="true">
                            {view.words.own.recent}
                        </button>
                        <button type="button" onClick={() => on.act("more")}>
                            {view.words.own.scheduled}
                        </button>
                    </span>
                    <small className={TP_LIST.heading}>{`${view.words.own.saved ?? ""} (${view.payees.length})`}</small>
                    {view.payees.map((payee) => (
                        <Row key={payee.id} view={view} on={on} payee={payee} />
                    ))}
                </div>
            </div>
        </Fragment>
    )
}
