import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { ACB_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankAcbLineProps = { readonly view: BankView; readonly on: BankActions; readonly line: BankLine }

/** One name of the line with its value. */
type PairProps = { readonly name: string | undefined; readonly value: string }

const Pair = (props: PairProps): ReactElement => (
    <div className={ACB_LINE.row}>
        <dt>{props.name}</dt>
        <dd>{props.value}</dd>
    </div>
)

/** ACB's opened line: a page of its own, a section with a blue bar beside its title and rows of name and value. */
export const BankAcbLine = (props: BankAcbLineProps): ReactElement => {
    const { view, line } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={ACB_LINE.page}>
                <span className={ACB_LINE.head}>
                    <button
                        type="button"
                        className={ACB_LINE.close}
                        aria-label={view.words.back}
                        onClick={props.on.back}
                    >
                        <PhoneGlyph name="bank/back" />
                    </button>
                    <b>{view.words.detailTitle}</b>
                </span>
                <dl className={ACB_LINE.rows}>
                    <b>{view.words.dealTitle}</b>
                    <Pair name={view.words.reference} value={line.code} />
                    <Pair name={view.words.dateTx} value={`${line.date} ${line.clock}`} />
                    <div className={ACB_LINE.row}>
                        <dt>{view.words.amount}</dt>
                        <dd className={ACB_LINE.sum} data-in={line.isIn}>
                            <BankMoney money={line.amount} words={view.words.simulated} />
                        </dd>
                    </div>
                    <Pair name={view.words.balance} value={line.after} />
                    <Pair name={view.words.contentTx} value={line.content} />
                </dl>
            </div>
        </Fragment>
    )
}
