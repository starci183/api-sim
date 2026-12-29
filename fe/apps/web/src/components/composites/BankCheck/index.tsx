import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankCheckProps = { readonly view: BankView; readonly on: BankActions }

/** The order read once more before it goes. */
export const BankCheck = (props: BankCheckProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_CHECK.card}>
            <BankMoney label={props.view.words.amount} money={props.view.money} words={props.view.words.simulated} />
        </div>
        <dl className={BANK_CHECK.card}>
            {[
                [props.view.words.holder, props.view.payee?.holder],
                [props.view.words.bankName, props.view.payee?.bank],
                [props.view.words.number, props.view.payee?.number],
                [props.view.words.content, props.view.content],
            ].map(([name, value]) => (
                <div key={name} className={BANK_CHECK.pair}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
        <button type="button" className={BANK_CHECK.main} disabled={props.view.isPending} onClick={props.on.send}>
            {props.view.words.confirm}
        </button>
    </Fragment>
)
