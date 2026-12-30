import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_SAFE } from "./classNames"

/** What the check is drawn from. */
type BankSafeProps = { readonly view: BankView; readonly on: BankActions }

/** The order as a list, where the money comes from, and the sum with the way on at the foot. */
export const BankSafe = (props: BankSafeProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_SAFE.card}>
            <b className={BANK_SAFE.title}>
                <PhoneGlyph name="bank/wallet" />
                {props.view.words.sendCard}
            </b>
            <dl className={BANK_SAFE.rows}>
                {[
                    [props.view.words.amount, `${props.view.amount}${props.view.unit}`],
                    [props.view.words.paidName, props.view.payee?.holder],
                    [props.view.words.bankName, props.view.picked?.short],
                    [props.view.words.cardNumberShort, props.view.payee?.number],
                    [props.view.words.content, props.view.content],
                ].map(([name, value]) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
        </div>
        <button type="button" className={BANK_SAFE.offer} onClick={() => props.on.act("more")}>
            <b>{props.view.words.offers}</b>
            <span>{props.view.words.chooseCode}</span>
            <PhoneGlyph name="bank/chevron" />
        </button>
        <span className={BANK_SAFE.source}>
            <b>{props.view.words.payNow}</b>
            <button type="button" aria-label={props.view.words.showBalance} onClick={props.on.toggleBalance}>
                <PhoneGlyph name="bank/eye" />
            </button>
        </span>
        <div className={BANK_SAFE.wallet}>
            <span className={BANK_SAFE.radio} aria-hidden="true" />
            <span>
                <b>{props.view.words.wallet}</b>
                <small>{props.view.isBalanceShown ? props.view.balance : "******"}</small>
            </span>
        </div>
        <div className={BANK_SAFE.foot}>
            <span className={BANK_SAFE.total}>
                <small>{props.view.words.total}</small>
                <BankMoney money={props.view.money} words={props.view.words.simulated} />
            </span>
            <button
                type="button"
                className={BANK_SAFE.go}
                data-pending={props.view.isPending}
                disabled={props.view.isPending}
                onClick={props.on.send}
            >
                <PhoneGlyph name="bank/lock" />
                {props.view.words.confirm}
            </button>
        </div>
    </Fragment>
)
