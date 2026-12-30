import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankView } from "@/modules/types"
import { TP_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankTpCheckProps = { readonly view: BankView; readonly on: BankActions }

/** TPBank's confirmation: the sum, the receiver on one card, the rest on another and the orange button. */
export const BankTpCheck = (props: BankTpCheckProps): ReactElement => {
    const { view, on } = props
    const facts = {
        [view.words.own.fromWord ?? ""]: view.ownNumber,
        [view.words.content]: view.content,
        [view.words.own.fee ?? ""]: view.words.own.feeValue,
        [view.words.method]: view.words.methodValue,
    }
    return (
        <Fragment reason="external: a bank app">
            <article className={TP_CHECK.page}>
                <div className={TP_CHECK.sum}>
                    <BankMoney money={view.money} words={view.words.simulated} />
                    <small>{view.spelled}</small>
                </div>
                <div className={TP_CHECK.who}>
                    <BankLogo
                        logo={view.picked?.logo ?? null}
                        statics={view.statics}
                        part="list"
                        height={22}
                        place={TP_CHECK.logo}
                    />
                    <b>{view.payee?.holder}</b>
                    <small>{`${view.payee?.number ?? ""} - ${view.payee?.bank ?? ""}`}</small>
                </div>
                <dl className={TP_CHECK.card}>
                    {Object.entries(facts).map(([name, value]) => (
                        <div key={name}>
                            <dt>{name}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
                <button type="button" className={TP_CHECK.confirm} disabled={view.isPending} onClick={on.send}>
                    {view.words.confirm}
                </button>
            </article>
        </Fragment>
    )
}
