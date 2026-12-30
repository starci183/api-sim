import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { BANK_DONE } from "./classNames"

/** What the receipt is drawn from. */
type BankDoneProps = { readonly view: BankView; readonly on: BankActions; readonly receipt: BankLine }

/** api-sim's own receipt in the bank's colours. */
export const BankDone = (props: BankDoneProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <output className={BANK_DONE.done}>
            <PhoneGlyph name="bank/check" />
            <b>{props.view.words.success}</b>
            <span className={BANK_DONE.muted}>{props.view.theme.name}</span>
        </output>
        <div className={BANK_DONE.card}>
            <BankMoney
                label={props.view.words.amount}
                money={props.receipt.amount}
                words={props.view.words.simulated}
            />
        </div>
        <dl className={BANK_DONE.card}>
            {[
                [props.view.words.holder, props.receipt.holder],
                [props.view.words.bankName, props.receipt.bank],
                [props.view.words.number, props.receipt.number],
                [props.view.words.content, props.receipt.content],
                [props.view.words.reference, props.receipt.code],
                [props.view.words.time, props.receipt.time],
            ].map(([name, value]) => (
                <div key={name} className={BANK_DONE.pair}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
        <button type="button" className={BANK_DONE.main} onClick={props.on.finish}>
            {props.view.words.done}
        </button>
    </Fragment>
)
