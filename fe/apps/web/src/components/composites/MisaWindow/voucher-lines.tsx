import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { MisaDeskState, MisaLine } from "@/modules/types"
import { money, quantity } from "./format"
import { Table } from "./pieces"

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
        <Table
            name="lines"
            ui={props.ui}
            heads={HEADS}
            body={props.lines.map((line, index) => (
                <tr key={`${line.code}-${index}`}>
                    <td data-cell="code">{line.code}</td>
                    <td data-cell="name">{line.name}</td>
                    <td data-cell="more">{line.unit}</td>
                    <td className="misa-num" data-cell="count">
                        {quantity(line.quantity)}
                    </td>
                    <td className="misa-num" data-cell="price">
                        {money(line.unitPrice)}
                    </td>
                    <td className="misa-num" data-cell="total">
                        {money(line.amount)}
                    </td>
                </tr>
            ))}
        />
    </Fragment>
)
