import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import { BankLogo } from "@/components/leaves/BankLogo"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { TP_HOME } from "./classNames"

/** What the home is drawn from. */
type BankTpHomeProps = { readonly view: BankView; readonly on: BankActions }

/** One door of the home: its word, its glyph and what it does. */
type Door = readonly [string, PhoneGlyphName, BankAct]

/** The four round buttons of the head. */
const ROUNDS: ReadonlyArray<Door> = [
    ["round_send", "bank/send", "send"],
    ["round_history", "bank/history", "history"],
    ["round_qr", "bank/qr", "myQr"],
    ["round_more", "bank/grid", "more"],
]

/** The services under them, four to a row. */
const GRID: ReadonlyArray<Door> = [
    ["grid_bill", "bank/bill", "bill"],
    ["grid_topup", "bank/topup", "topup"],
    ["grid_card", "bank/card", "card"],
    ["grid_save", "bank/save", "save"],
    ["grid_special", "bank/joined", "more"],
    ["grid_gift", "bank/gift", "gift"],
    ["grid_loan", "bank/wallet", "loan"],
    ["grid_lookup", "bank/search", "more"],
]

/** The places of the tab bar, the QR button between the second and the third. */
const PLACES: ReadonlyArray<Door> = [
    ["bar_home", "bank/home", "more"],
    ["bar_market", "bank/grid", "more"],
    ["bar_scan", "bank/scan", "scan"],
    ["bar_services", "bank/bank", "more"],
    ["bar_me", "bank/user", "more"],
]

/** The purple head: the greeting, the account with what it holds and the four round buttons. */
const Head = (props: BankTpHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <div className={TP_HOME.head}>
            <span className={TP_HOME.hello}>
                <BankLogo logo={view.theme.logo} statics={view.statics} part="list" height={18} place={TP_HOME.mark} />
                <small>{view.words.hello}</small>
                <b>{view.person.toUpperCase()}</b>
                <button type="button" aria-label={view.words.acts.more} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/bell" />
                </button>
            </span>
            <span className={TP_HOME.account}>
                <small>{view.ownNumber}</small>
                <b>{view.isBalanceShown ? view.balance : view.words.own.hidden}</b>
                <button type="button" aria-label={view.words.showBalance} onClick={on.toggleBalance}>
                    <PhoneGlyph name="bank/eye" />
                </button>
            </span>
            <span className={TP_HOME.rounds}>
                {ROUNDS.map(([name, glyph, act]) => (
                    <button key={name} type="button" className={TP_HOME.round} onClick={() => on.act(act)}>
                        <PhoneGlyph name={glyph} />
                        {view.words.own[name]}
                    </button>
                ))}
            </span>
        </div>
    )
}

/** TPBank's home: the head, a notice, the services and the tab bar with its round QR button. */
export const BankTpHome = (props: BankTpHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TP_HOME.page}>
                <Head view={view} on={on} />
                <p className={TP_HOME.notice}>{view.words.banner}</p>
                <div className={TP_HOME.grid}>
                    {GRID.map(([name, glyph, act]) => (
                        <button key={name} type="button" className={TP_HOME.tile} onClick={() => on.act(act)}>
                            <PhoneGlyph name={glyph} />
                            <span>{view.words.own[name]}</span>
                        </button>
                    ))}
                </div>
            </div>
            <nav className={TP_HOME.bar}>
                {PLACES.map(([name, glyph, act], place) => (
                    <button
                        key={name}
                        type="button"
                        className={TP_HOME.item}
                        data-qr={act === "scan"}
                        data-active={place === 0}
                        onClick={() => on.act(act)}
                    >
                        <PhoneGlyph name={glyph} />
                        <span>{view.words.own[name]}</span>
                    </button>
                ))}
            </nav>
        </Fragment>
    )
}
