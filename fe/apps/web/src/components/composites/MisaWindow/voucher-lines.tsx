import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { MisaDeskState, MisaLine } from "@/modules/types"
import { money, quantity } from "./format"

const HEADS: ReadonlyArray<readonly [string, string]> = [
    ["c_itemCode", ""],
    ["c_itemName", ""],
    ["c_unit", ""],
    ["c_quantity", "misa-num"],
    ["c_price", "misa-num"],
    ["c_total", "misa-num"],
]

/** The words and the lines. */
interface VoucherLinesProps {
    readonly ui: MisaDeskState["ui"]
    readonly lines: ReadonlyArray<MisaLine>
}

/** What was sold, line by line. */
export const VoucherLines = (props: VoucherLinesProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <div className="misa-table">
            <table>
                <thead>
                    <tr>
                        {HEADS.map(([head, look]) => (
                            <th key={head} className={look}>
                                {props.ui(head)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {props.lines.map((line, index) => (
                        <tr key={`${line.code}-${index}`}>
                            <td>{line.code}</td>
                            <td>{line.name}</td>
                            <td>{line.unit}</td>
                            <td className="misa-num">{quantity(line.quantity)}</td>
                            <td className="misa-num">{money(line.unitPrice)}</td>
                            <td className="misa-num">{money(line.amount)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </Fragment>
)
