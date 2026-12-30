import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaRowJobs } from "@/components/branches/MisaRowJobs"
import { MisaGreyed } from "@/components/branches/MisaGreyed"
import { MisaTable, MisaTableEmpty } from "@/components/branches/MisaTable"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import { MisaFigure } from "@/components/leaves/MisaFigure"
import type { DeskSkinProps, MisaDeskState, MisaRequestRecord } from "@/modules/types"

/** The record a row stands for: a voucher's row has its request's id behind `v:`. */
const requestOf = (state: MisaDeskState, rowId: string): MisaRequestRecord | undefined =>
    state.data.requests.find((request) => request.id === rowId.replace(/^v:/, ""))

const HEADS: ReadonlyArray<readonly [string, string]> = [
    ["c_posted", ""],
    ["c_number", ""],
    ["c_customer", ""],
    ["c_total", "misa-num"],
    ["c_action", ""],
]

/** The books and what the screen is given. */
interface MisaSalesProps extends DeskSkinProps {
    readonly books: MisaDeskState
}

/** The vouchers, one a row. */
const SalesTable = (props: MisaSalesProps): ReactElement => {
    const { books, on } = props
    const { rows } = props.props.kind
    return (
        <Fragment reason="external: MISA AMIS">
            <MisaTable
                name="vouchers"
                ui={books.ui}
                heads={HEADS}
                body={rows.map((row) => {
                    const request = requestOf(books, row.id)
                    if (request === undefined) return null
                    return (
                        <tr key={row.id} data-enter={props.props.newRowIds.includes(row.id) || undefined}>
                            <td data-cell="date">
                                <MisaFigure value={request.date} />
                            </td>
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
                                <MisaFigure value={request.total} />
                            </td>
                            <td className="misa-wide" data-cell="job">
                                <MisaRowJobs row={row} press={on.press} />
                            </td>
                        </tr>
                    )
                })}
                after={rows.length === 0 ? <MisaTableEmpty label={books.ui("empty")} /> : null}
            />
        </Fragment>
    )
}

/** The title, the utilities menu and the greyed button to add. */
const Title = (props: MisaSalesProps): ReactElement => {
    const { books, on } = props
    const { ui } = books
    const [isOpen, setIsOpen] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-title">
                <h1>{ui("sales")}</h1>
                <span className="misa-grow" />
                <button
                    type="button"
                    className="misa-button misa-button--pill"
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    {ui("utilities")}
                    <MisaGlyph name="caret" />
                </button>
                <MisaGreyed
                    look="misa-button misa-button--green"
                    name={ui("add")}
                    notice={ui("greyed")}
                    text={ui("add")}
                />
                {isOpen ? (
                    <span className="misa-menu misa-menu--title">
                        <button type="button" onClick={() => on.openKind("requests")}>
                            {ui("fromRequests")}
                        </button>
                    </span>
                ) : null}
            </div>
        </Fragment>
    )
}

/** The sales transactions: the vouchers made from the app's requests. */
export const MisaSales = (props: MisaSalesProps): ReactElement => {
    const { books } = props
    const { ui } = books
    const { rows } = props.props.kind
    const total = rows.reduce((sum, row) => sum + (requestOf(books, row.id)?.total ?? 0), 0)
    return (
        <>
            <Title {...props} />
            <Fragment reason="external: MISA AMIS">
                <div className="misa-tiles">
                    {["yearRevenue", "totalDue"].map((id) => (
                        <div key={id}>
                            <span>{ui(id)}</span>
                            <b>
                                <MisaFigure value={total} />
                            </b>
                        </div>
                    ))}
                </div>
            </Fragment>
            <SalesTable {...props} />
            <Fragment reason="external: MISA AMIS">
                <div className="misa-foot">{ui("count", { count: rows.length })}</div>
            </Fragment>
        </>
    )
}
