import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { BIDV_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankBidvLineProps = { readonly view: BankView; readonly on: BankActions; readonly line: BankLine }

/** What one row says. */
type RowProps = { readonly name: string | undefined; readonly value: string }

const Row = (props: RowProps): ReactElement => (
    <div className={BIDV_LINE.row}>
        <dt>{props.name}</dt>
        <dd>{props.value}</dd>
    </div>
)

/** BIDV's opened transfer: a sheet from the bottom over the dimmed list, rows of name and value. */
export const BankBidvLine = (props: BankBidvLineProps): ReactElement => {
    const { view, line } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={BIDV_LINE.dim}>
                <div className={BIDV_LINE.sheet}>
                    <span className={BIDV_LINE.top}>
                        <b>{view.words.detailTitle}</b>
                        <button type="button" aria-label={view.words.close} onClick={props.on.back}>
                            <PhoneGlyph name="bank/close" />
                        </button>
                    </span>
                    <dl className={BIDV_LINE.rows}>
                        <Row name={view.words.dateTx} value={`${line.clock} ${line.date}`} />
                        <Row name={view.words.reference} value={line.code} />
                        <Row name={view.words.contentTx} value={line.content} />
                        <div className={BIDV_LINE.row}>
                            <dt>{view.words.own.txSum}</dt>
                            <dd className={BIDV_LINE.sum} data-in={line.isIn}>
                                <BankMoney money={line.amount} words={view.words.simulated} />
                            </dd>
                        </div>
                        <Row name={view.words.balance} value={line.after} />
                    </dl>
                    <button type="button" className={BIDV_LINE.report} onClick={() => props.on.act("more")}>
                        {view.words.own.report}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
