import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"
import { day, money, requestOf } from "./format"
import { NoData, RowJobs } from "./pieces"

const HEADS: ReadonlyArray<readonly [string, string]> = [
    ["c_posted", ""],
    ["c_number", ""],
    ["c_customer", ""],
    ["c_total", "misa-num"],
    ["c_action", ""],
]

/** The books and what the screen is given. */
interface SalesTableProps extends DeskSkinProps {
    readonly books: MisaDeskState
}

/** The vouchers, one a row. */
export const SalesTable = (props: SalesTableProps): ReactElement => {
    const { books, on } = props
    const { rows } = props.props.kind
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-table">
                <table>
                    <thead>
                        <tr>
                            {HEADS.map(([head, look]) => (
                                <th key={head} className={look}>
                                    {books.ui(head)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const request = requestOf(books, row.id)
                            if (request === undefined) return null
                            return (
                                <tr key={row.id} data-enter={props.props.newRowIds.includes(row.id)}>
                                    <td>{day(request.date)}</td>
                                    <td>
                                        <button type="button" className="misa-link" onClick={() => on.openRow(row.id)}>
                                            {row.title}
                                        </button>
                                    </td>
                                    <td>{request.customerName}</td>
                                    <td className="misa-num">{money(request.total)}</td>
                                    <td>
                                        <RowJobs row={row} press={on.press} />
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
                {rows.length === 0 ? <NoData label={books.ui("empty")} /> : null}
            </div>
        </Fragment>
    )
}
