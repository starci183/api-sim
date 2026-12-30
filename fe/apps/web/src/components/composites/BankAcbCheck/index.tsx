import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { ACB_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankAcbCheckProps = { readonly view: BankView; readonly on: BankActions }

/** What one card of rows is drawn from: its head, and each name with its value. */
type CardProps = {
    readonly head?: string | undefined
    readonly rows: ReadonlyArray<readonly [string | undefined, string | undefined]>
}

const Card = (props: CardProps): ReactElement => (
    <dl className={ACB_CHECK.card}>
        {props.head === undefined ? null : <b>{props.head}</b>}
        {props.rows.map(([name, value]) => (
            <div key={name} className={ACB_CHECK.row}>
                <dt>{name}</dt>
                <dd>{value}</dd>
            </div>
        ))}
    </dl>
)

/** ACB's confirmation: the amount on solid blue, who sends and who receives, when and who pays the fee. */
export const BankAcbCheck = (props: BankAcbCheckProps): ReactElement => {
    const { view } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={ACB_CHECK.sum}>
                <BankMoney money={view.money} words={view.words.simulated} />
                <span>{view.spelled}</span>
            </div>
            <span className={ACB_CHECK.party}>
                <PhoneGlyph name="bank/send" />
                {view.words.own.sender}
            </span>
            <div className={ACB_CHECK.name}>
                <b>{view.person}</b>
                <span>{view.words.paymentAccount}</span>
                <span>{view.ownNumber}</span>
            </div>
            <span className={ACB_CHECK.party}>
                <PhoneGlyph name="bank/bank" />
                {view.words.own.receiver}
            </span>
            <Card
                head={view.words.own.fastTitle}
                rows={[
                    [view.words.holder, view.payee?.holder],
                    [view.words.own.bankName, `${view.picked?.short ?? view.payee?.bank} - ${view.picked?.full ?? ""}`],
                    [view.words.own.receiverAccount, view.payee?.number],
                ]}
            />
            <Card
                rows={[
                    [view.words.own.when, view.words.own.whenNow],
                    [view.words.own.payer, view.words.own.payerValue],
                ]}
            />
            <Card rows={[[view.words.content, view.content]]} />
            <button type="button" className={ACB_CHECK.confirm} disabled={view.isPending} onClick={props.on.send}>
                {view.words.confirm}
            </button>
        </Fragment>
    )
}
