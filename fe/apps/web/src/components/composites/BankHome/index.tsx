import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankSection, BankView } from "@/modules/types"
import { BANK_HOME } from "./classNames"

/** Which part of the home, and what it is drawn from. */
type BankHomeProps = { readonly view: BankView; readonly on: BankActions; readonly section: BankSection }

/** What a piece of the money is drawn from. */
type MoneyProps = { readonly view: BankView; readonly on: BankActions }

/** The person's money, which the eye hides. */
const Balance = (props: MoneyProps): ReactElement => (
    <span className={BANK_HOME.balance}>
        <b>{props.view.isBalanceShown ? props.view.balance : "******"}</b>
        <button
            type="button"
            className={BANK_HOME.eye}
            aria-label={props.view.words.showBalance}
            aria-pressed={props.view.isBalanceShown}
            onClick={props.on.toggleBalance}
        >
            <PhoneGlyph name="bank/eye" />
        </button>
    </span>
)

/** The card of the account: the person, the number, the money, and the strip to the history. */
const Account = (props: MoneyProps): ReactElement => (
    <div className={BANK_HOME.account}>
        {props.view.theme.logo === null ? null : (
            <span className={BANK_HOME.crest} aria-hidden="true">
                <BankLogo logo={props.view.theme.logo} statics={props.view.statics} part="mark" height={96} />
            </span>
        )}
        <span className={BANK_HOME.name}>
            <span className={BANK_HOME.face} aria-hidden="true">
                <PhoneGlyph name="bank/user" />
            </span>
            <span>
                <b>{props.view.person}</b>
                <small>{props.view.words.rank}</small>
            </span>
            <button type="button" className={BANK_HOME.chip} onClick={() => props.on.act("scan")}>
                <PhoneGlyph name="bank/scan" />
                {props.view.words.qr}
            </button>
        </span>
        <span className={BANK_HOME.number}>
            {props.view.words.accountNumber} <b>{props.view.ownNumber}</b>
            <button type="button" aria-label={props.view.words.copy} onClick={() => props.on.act("more")}>
                <PhoneGlyph name="bank/copy" />
            </button>
        </span>
        <span className={BANK_HOME.number}>
            {props.view.words.balance}
            <Balance view={props.view} on={props.on} />
        </span>
        <span className={BANK_HOME.strip}>
            <button type="button" onClick={() => props.on.act("history")}>
                <PhoneGlyph name="bank/history" />
                {props.view.words.transferHistory}
            </button>
            <button type="button" onClick={() => props.on.act("card")}>
                <PhoneGlyph name="bank/card" />
                {props.view.words.accountsAndCards}
            </button>
        </span>
    </div>
)

/** The wallets side by side, each hidden behind stars until the eye is pressed. */
const Wallets = (props: MoneyProps): ReactElement => (
    <div className={BANK_HOME.card}>
        <div className={BANK_HOME.wallets}>
            <span className={BANK_HOME.wallet}>
                <span className={BANK_HOME.muted}>{props.view.words.wallet}</span>
                <Balance view={props.view} on={props.on} />
            </span>
            {[props.view.words.payLater, props.view.words.pouch].map((name) => (
                <button key={name} type="button" className={BANK_HOME.wallet} onClick={() => props.on.act("more")}>
                    <span className={BANK_HOME.muted}>{name}</span>
                    <b>******</b>
                </button>
            ))}
        </div>
        <button type="button" className={BANK_HOME.link} onClick={() => props.on.act("finance")}>
            {props.view.words.financeCentre}
        </button>
    </div>
)

/** One part of the home that holds the person or their money. */
export const BankHome = (props: BankHomeProps): ReactElement | null => {
    const { section, view, on } = props
    if (section === "account")
        return (
            <Fragment reason="external: a bank app">
                <Account view={view} on={on} />
            </Fragment>
        )
    if (section === "wallets")
        return (
            <Fragment reason="external: a bank app">
                <Wallets view={view} on={on} />
            </Fragment>
        )
    if (section === "person")
        return (
            <Fragment reason="external: a bank app">
                <div className={BANK_HOME.person}>
                    <span className={BANK_HOME.face} aria-hidden="true">
                        <PhoneGlyph name="bank/user" />
                    </span>
                    <b>
                        {view.person}
                        {view.theme.head === "circles" ? <small>{view.words.member}</small> : null}
                    </b>
                </div>
            </Fragment>
        )
    if (section === "pots")
        return (
            <Fragment reason="external: a bank app">
                <div className={BANK_HOME.two}>
                    <div className={BANK_HOME.card}>
                        <span className={BANK_HOME.muted}>{view.words.mainAccount}</span>
                        <Balance view={view} on={on} />
                    </div>
                    <button type="button" className={BANK_HOME.card} onClick={() => on.act("loan")}>
                        <span className={BANK_HOME.muted}>{view.words.loanCard}</span>
                        <b>******</b>
                    </button>
                </div>
            </Fragment>
        )
    if (section !== "balance") return null
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_HOME.card}>
                <span className={BANK_HOME.muted}>
                    {view.theme.id === "mbbank" ? view.words.totalBalance : view.maskedNumber}
                    {view.theme.head === "circles" ? <PhoneGlyph name="bank/copy" /> : null}
                </span>
                <Balance view={view} on={on} />
                {view.theme.head === "circles" ? (
                    <button
                        type="button"
                        className={BANK_HOME.go}
                        aria-label={view.words.history}
                        onClick={() => on.act("history")}
                    >
                        <PhoneGlyph name="bank/arrow" />
                    </button>
                ) : null}
            </div>
        </Fragment>
    )
}
