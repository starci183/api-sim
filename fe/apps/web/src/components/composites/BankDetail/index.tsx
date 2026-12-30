import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankLine, BankView } from "@/modules/types"
import { BANK_DETAIL } from "./classNames"

/** What one transfer is drawn from. */
type BankDetailProps = { readonly view: BankView; readonly line: BankLine }

/** One transfer opened from the history. */
export const BankDetail = (props: BankDetailProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <dl className={BANK_DETAIL.lines}>
            {[
                [props.view.words.reference, props.line.code],
                [props.view.words.dateTx, `${props.line.date} ${props.line.time}`],
            ].map(([name, value]) => (
                <div key={name} className={BANK_DETAIL.row}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
            <div className={BANK_DETAIL.row}>
                <dt>{props.view.words.paidAmount}</dt>
                <dd className={BANK_DETAIL.sum}>
                    <BankMoney money={props.line.amount} words={props.view.words.simulated} />
                </dd>
            </div>
            <div className={BANK_DETAIL.row}>
                <dt>{props.view.words.contentTx}</dt>
                <dd>{props.line.content}</dd>
            </div>
        </dl>
    </Fragment>
)
