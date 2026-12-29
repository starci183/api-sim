import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankLine, BankView } from "@/modules/types"
import { MB_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankMbLineProps = { readonly view: BankView; readonly line: BankLine }

/** MB's opened line: the card of the check again, holding what this line did. */
export const BankMbLine = (props: BankMbLineProps): ReactElement => {
    const { view, line } = props
    const rows: ReadonlyArray<readonly [string | undefined, string]> = [
        [view.words.reference, line.code],
        [view.words.dateTx, `${line.date} ${line.clock}`],
        [view.words.contentTx, line.content],
        [view.words.own.balanceName, line.after],
    ]
    return (
        <Fragment reason="external: a bank app">
            <div className={MB_LINE.page}>
                <div className={MB_LINE.card}>
                    <div className={MB_LINE.sum} data-in={line.isIn}>
                        <small>{view.words.own.sumName}</small>
                        <BankMoney money={line.amount} words={view.words.simulated} />
                    </div>
                    <dl>
                        {rows.map(([name, value]) => (
                            <div key={name} className={MB_LINE.row}>
                                <dt>{name}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </Fragment>
    )
}
