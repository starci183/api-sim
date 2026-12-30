import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { TP_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankTpLineProps = { readonly view: BankView; readonly on: BankActions; readonly line: BankLine }

/** TPBank's opened line: the message of the chat made large, what it was and one button back to sending. */
export const BankTpLine = (props: BankTpLineProps): ReactElement => {
    const { view, on, line } = props
    const facts = [
        [view.words.holder, line.holder],
        [view.words.number, line.number === "" ? "" : `${line.number} \u00b7 ${line.bank}`],
        [view.words.reference, line.code],
        [view.words.time, `${line.date} ${line.clock}`],
    ]
    return (
        <Fragment reason="external: a bank app">
            <section className={TP_LINE.page}>
                <figure className={TP_LINE.bubble} data-in={line.isIn}>
                    <BankMoney money={line.amount} words={view.words.simulated} />
                    <figcaption>{line.content}</figcaption>
                </figure>
                <table className={TP_LINE.facts}>
                    <tbody>
                        {facts
                            .filter(([, value]) => value !== "")
                            .map(([name, value]) => (
                                <tr key={name}>
                                    <th scope="row">{name}</th>
                                    <td>{value}</td>
                                </tr>
                            ))}
                    </tbody>
                </table>
                <button type="button" className={TP_LINE.again} onClick={() => on.act("send")}>
                    {view.words.transfer}
                </button>
            </section>
        </Fragment>
    )
}
