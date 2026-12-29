import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskRow, MisaDeskState, MisaRequestRecord } from "@/modules/types"
import { day, requestOf } from "./format"
import { NoData } from "./pieces"

const BOOKED = 1
const HEADS = ["c_date", "c_origin", "c_type", "c_code", "c_customer", "c_state", "c_action"]

/** One request, its row, and what the accountant can do with it. */
interface LineProps {
    readonly ui: MisaDeskState["ui"]
    readonly row: DeskRow
    readonly request: MisaRequestRecord
    readonly isNew: boolean
    readonly isOpen: boolean
    readonly toggle: () => void
    readonly press: (jobId: string) => void
    readonly view: () => void
}

type ActionsProps = Omit<LineProps, "isNew">

/** The button of a row: the voucher once booked, else booking with a caret for the other jobs. */
const Actions = (props: ActionsProps): ReactElement => {
    const { ui, row, request, isOpen, toggle, press, view } = props
    if (request.status === BOOKED) {
        return (
            <button type="button" className="misa-link" onClick={view}>
                {ui("view")}
            </button>
        )
    }
    return (
        <Fragment reason="external: MISA AMIS">
            <span className="misa-split">
                <button type="button" className="misa-link" onClick={() => press("book")}>
                    {ui("make")}
                </button>
                <button
                    type="button"
                    className="misa-link"
                    aria-label={row.title}
                    aria-expanded={isOpen}
                    onClick={toggle}
                >
                    <MisaGlyph name="caret" />
                </button>
            </span>
            {isOpen ? (
                <span className="misa-menu">
                    {row.jobs.map((job) => (
                        <button key={job.id} type="button" onClick={() => press(job.id)}>
                            {job.label}
                        </button>
                    ))}
                </span>
            ) : null}
        </Fragment>
    )
}

const Line = (props: LineProps): ReactElement => {
    const { ui, row, request } = props
    return (
        <tr data-enter={props.isNew}>
            <td>{day(request.date)}</td>
            <td>{request.orgRefNo}</td>
            <td>{ui(`type_${request.voucherType}`)}</td>
            <td>{request.customerCode}</td>
            <td>{request.customerName}</td>
            <td>
                <span className="misa-status" data-tone={row.tone}>
                    {row.status}
                </span>
                {row.note === "" ? null : <span className="misa-why">{row.note}</span>}
            </td>
            <td className="misa-action">
                <Actions {...props} />
            </td>
        </tr>
    )
}

/** The rows on show and what pressing on them does. */
interface RequestTableProps {
    readonly books: MisaDeskState
    readonly rows: ReadonlyArray<DeskRow>
    readonly newRowIds: ReadonlyArray<string>
    readonly press: (row: DeskRow, jobId: string) => void
    readonly view: (rowId: string) => void
}

/** The table of the requests. */
export const RequestTable = (props: RequestTableProps): ReactElement => {
    const { books, rows } = props
    const [menu, setMenu] = useState("")
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-table">
                <table>
                    <thead>
                        <tr>
                            {HEADS.map((head) => (
                                <th key={head}>{books.ui(head)}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const request = requestOf(books, row.id)
                            if (request === undefined) return null
                            return (
                                <Line
                                    key={row.id}
                                    ui={books.ui}
                                    row={row}
                                    request={request}
                                    isNew={props.newRowIds.includes(row.id)}
                                    isOpen={menu === row.id}
                                    toggle={() => setMenu(menu === row.id ? "" : row.id)}
                                    press={(jobId) => {
                                        setMenu("")
                                        props.press(row, jobId)
                                    }}
                                    view={() => props.view(row.id)}
                                />
                            )
                        })}
                    </tbody>
                </table>
                {rows.length === 0 ? <NoData label={books.ui("empty")} /> : null}
            </div>
        </Fragment>
    )
}
