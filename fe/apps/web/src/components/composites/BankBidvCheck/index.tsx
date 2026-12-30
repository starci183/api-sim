import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BIDV_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankBidvCheckProps = { readonly view: BankView; readonly on: BankActions }

/** BIDV's confirmation: the boxed warning, one white card of rows, and the dark pill at the foot. */
export const BankBidvCheck = (props: BankBidvCheckProps): ReactElement => {
    const { view } = props
    const rows: ReadonlyArray<readonly [string | undefined, string | undefined, string?]> = [
        [view.words.sourceAccount, view.ownNumber],
        [view.words.own.payeeAccount, view.payee?.number],
        [view.words.own.payeeName, view.payee?.holder, BIDV_CHECK.holder],
        [view.words.own.payeeBank, `${view.picked?.short ?? view.payee?.bank} - ${view.picked?.full ?? ""}`],
        [view.words.method, view.words.methodValue],
        [view.words.fee, view.words.free],
    ]
    return (
        <Fragment reason="external: a bank app">
            <p className={BIDV_CHECK.info}>
                <PhoneGlyph name="bank/info" />
                {view.words.reviewInfo}
            </p>
            <dl className={BIDV_CHECK.card}>
                {rows.map(([name, value, mark]) => (
                    <div key={name} className={BIDV_CHECK.row}>
                        <dt>{name}</dt>
                        <dd className={mark}>{value}</dd>
                    </div>
                ))}
                <div className={BIDV_CHECK.row}>
                    <dt>{view.words.own.debit}</dt>
                    <dd className={BIDV_CHECK.sum}>
                        <BankMoney money={view.money} words={view.words.simulated} />
                    </dd>
                </div>
                <div className={BIDV_CHECK.row}>
                    <dt>{view.words.dateTx}</dt>
                    <dd>{view.today.replace(",", "")}</dd>
                </div>
                <div className={BIDV_CHECK.row}>
                    <dt>{view.words.content}</dt>
                    <dd>{view.content}</dd>
                </div>
            </dl>
            <button type="button" className={BIDV_CHECK.confirm} disabled={view.isPending} onClick={props.on.send}>
                {view.words.confirm}
            </button>
        </Fragment>
    )
}
