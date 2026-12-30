import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"
import { day, money, requestOf } from "./format"
import { Table, NoData, RowJobs } from "./pieces"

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
            <Table
                name="vouchers"
                ui={books.ui}
                heads={HEADS}
                body={rows.map((row) => {
                    const request = requestOf(books, row.id)
                    if (request === undefined) return null
                    return (
                        <tr key={row.id} data-enter={props.props.newRowIds.includes(row.id) || undefined}>
                            <td data-cell="date">{day(request.date)}</td>
                            <td data-cell="number">
                                <button
                                    type="button"
                                    className="misa-link misa-cover"
                                    onClick={() => on.openRow(row.id)}
                                >
                                    {row.title}
                                </button>
                            </td>
                            <td data-cell="name">{request.customerName}</td>
                            <td className="misa-num" data-cell="total">
                                {money(request.total)}
                            </td>
                            <td className="misa-wide" data-cell="job">
                                <RowJobs row={row} press={on.press} />
                            </td>
                        </tr>
                    )
                })}
                after={rows.length === 0 ? <NoData label={books.ui("empty")} /> : null}
            />
        </Fragment>
    )
}
