import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_SUMMARY } from "./classNames"

/** What the summary is drawn from. */
type BankSummaryProps = { readonly view: BankView; readonly on: BankActions }

/** The pairs of one card: what a thing is called and what it is. */
type PairsProps = { readonly pairs: ReadonlyArray<readonly [string, string]> }

const Pairs = (props: PairsProps): ReactElement => (
    <dl className={BANK_SUMMARY.card}>
        {props.pairs.map(([name, value]) => (
            <div key={name} className={BANK_SUMMARY.pair}>
                <dt>{name}</dt>
                <dd>{value}</dd>
            </div>
        ))}
    </dl>
)

/** The order summed up on two cards, and the confirmation at the foot. */
export const BankSummary = (props: BankSummaryProps): ReactElement => {
    const { words } = props.view
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_SUMMARY.sum}>
                <BankMoney label={words.amountSend} money={props.view.money} words={words.simulated} />
            </div>
            <Pairs
                pairs={[
                    [words.paidName, props.view.payee?.holder ?? ""],
                    [words.receivingBank, props.view.picked?.short ?? ""],
                    [words.receivingAccount, props.view.payee?.number ?? ""],
                    [words.content, props.view.content],
                ]}
            />
            <Pairs
                pairs={[
                    [words.dealType, words.dealFast],
                    [words.source, words.mainAccount],
                    [words.fee, words.free],
                ]}
            />
            <button type="button" className={BANK_SUMMARY.go} disabled={props.view.isPending} onClick={props.on.send}>
                {words.confirmTitle}
            </button>
        </Fragment>
    )
}
