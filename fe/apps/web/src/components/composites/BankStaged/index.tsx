import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_STAGED } from "./classNames"

/** What the order is drawn from. */
type BankStagedProps = { readonly view: BankView; readonly on: BankActions }

/** The money and the receiver, each on its card. */
const Ends = (props: BankStagedProps): ReactElement => (
    <>
        <span className={BANK_STAGED.tab}>
            {props.view.words.source}
            <button type="button" aria-label={props.view.words.showBalance} onClick={props.on.toggleBalance}>
                <PhoneGlyph name="bank/eye" />
            </button>
        </span>
        <div className={BANK_STAGED.source}>
            {props.view.theme.logo === null ? null : (
                <BankLogo logo={props.view.theme.logo} statics={props.view.statics} part="list" height={24} />
            )}
            <span>
                <b>{props.view.isBalanceShown ? props.view.balance : "*** *** VND"}</b>
                <small>{`${props.view.ownNumber} · ${props.view.person}`}</small>
            </span>
            <PhoneGlyph name="bank/caret" />
        </div>
        <b className={BANK_STAGED.label}>{props.view.words.toReceiver}</b>
        <div className={BANK_STAGED.receiver}>
            <span className={BANK_STAGED.face} aria-hidden="true">
                {props.view.picked?.logo == null ? (
                    <PhoneGlyph name="bank/bank" />
                ) : (
                    <BankLogo logo={props.view.picked.logo} statics={props.view.statics} part="list" height={24} />
                )}
            </span>
            <span>
                <b>{props.view.payee?.holder}</b>
                <small>{`${props.view.payee?.number ?? ""} · ${props.view.picked?.short ?? ""}_${props.view.picked?.full ?? ""}`}</small>
            </span>
        </div>
    </>
)

/** The order with both ends on top, the amount with its words and the way on as a pill at the foot. */
export const BankStaged = (props: BankStagedProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_STAGED.fields}>
            <Ends view={props.view} on={props.on} />
            <span className={BANK_STAGED.heading}>
                <b>{props.view.words.transferInfo}</b>
                <button type="button" onClick={() => props.on.act("more")}>
                    {props.view.words.limit}
                </button>
            </span>
            <label className={BANK_STAGED.box}>
                <small>{props.view.words.amount}</small>
                <input
                    inputMode="none"
                    autoComplete="off"
                    value={props.view.amount}
                    onFocus={() => props.on.showPad(true)}
                    onClick={() => props.on.showPad(true)}
                    onChange={(event) => props.on.writeAmount(event.target.value)}
                />
                <span className={BANK_STAGED.chip}>{props.view.unit}</span>
                {props.view.spelled === "" ? null : <em className={BANK_STAGED.inwords}>{props.view.spelled}</em>}
            </label>
            {props.view.isShort ? <output>{props.view.words.short}</output> : null}
            <label className={BANK_STAGED.box}>
                <small>{props.view.words.content}</small>
                <input
                    autoComplete="off"
                    value={props.view.content}
                    onChange={(event) => props.on.writeContent(event.target.value)}
                />
            </label>
            <b className={BANK_STAGED.label}>{props.view.words.category}</b>
            <div className={BANK_STAGED.chips}>
                {[props.view.words.categoryBills, props.view.words.categoryFood, props.view.words.categoryTravel].map(
                    (name) => (
                        <button key={name} type="button" onClick={() => props.on.act("more")}>
                            {name}
                        </button>
                    ),
                )}
            </div>
            <span className={BANK_STAGED.note}>{props.view.words.napas}</span>
        </div>
        {props.view.isPadUp ? null : (
            <button type="button" className={BANK_STAGED.go} disabled={!props.view.isReady} onClick={props.on.review}>
                {props.view.words.next}
            </button>
        )}
    </Fragment>
)
