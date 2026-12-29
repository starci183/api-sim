import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { BANK_HOME } from "./classNames"

/** What the home of the bank app is drawn from. */
type BankHomeProps = { readonly view: BankView; readonly on: BankActions }

const GLYPHS: Readonly<Record<BankAct, PhoneGlyphName>> = {
    send: "bank/send",
    scan: "bank/scan",
    history: "bank/history",
    bill: "bank/bill",
    topup: "bank/topup",
    save: "bank/save",
    card: "bank/card",
    gift: "bank/gift",
}

/** The person's money, which the eye hides. */
const Balance = (props: BankHomeProps): ReactElement => (
    <>
        <span className={BANK_HOME.muted}>{props.view.words.balance}</span>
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
    </>
)

/** The card at the top, the way each kind of bank shows the person's money. */
const Money = (props: BankHomeProps): ReactElement => {
    if (props.view.theme.home === "account")
        return (
            <div className={BANK_HOME.account}>
                <b>{props.view.person}</b>
                <Balance view={props.view} on={props.on} />
            </div>
        )
    if (props.view.theme.home === "sheet")
        return (
            <div className={BANK_HOME.two}>
                <div className={BANK_HOME.card}>
                    <Balance view={props.view} on={props.on} />
                </div>
                <div className={BANK_HOME.card}>
                    <span className={BANK_HOME.muted}>{props.view.words.account}</span>
                    <b>{props.view.person}</b>
                </div>
            </div>
        )
    return (
        <div className={BANK_HOME.card}>
            <b>{props.view.person}</b>
            <Balance view={props.view} on={props.on} />
        </div>
    )
}

/** What the home offers; sending, scanning and the history work, the rest is only there to be seen. */
const Acts = (props: BankHomeProps): ReactElement => {
    const presses: Readonly<Partial<Record<BankAct, () => void>>> = {
        send: props.on.openForm,
        scan: props.on.openScan,
        history: props.on.openHistory,
    }
    return (
        <div className={BANK_HOME.acts} data-count={props.view.theme.acts.length}>
            {props.view.theme.acts.map((act) => {
                const press = presses[act]
                const face = (
                    <>
                        <span className={BANK_HOME.tile}>
                            <PhoneGlyph name={GLYPHS[act]} />
                        </span>
                        {props.view.words.acts[act]}
                    </>
                )
                return press === undefined ? (
                    <span key={act} className={BANK_HOME.act}>
                        {face}
                    </span>
                ) : (
                    <button key={act} type="button" className={BANK_HOME.act} onClick={press}>
                        {face}
                    </button>
                )
            })}
        </div>
    )
}

/** The top of the home of the bank app: the money, and what can be done. */
export const BankHome = (props: BankHomeProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <Money view={props.view} on={props.on} />
        <div className={BANK_HOME.card}>
            <Acts view={props.view} on={props.on} />
        </div>
    </Fragment>
)
