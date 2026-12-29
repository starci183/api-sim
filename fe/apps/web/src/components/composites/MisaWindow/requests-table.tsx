import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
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
    readonly open: () => void
    readonly press: (jobId: string) => void
    readonly view: () => void
}

type ActionsProps = Pick<LineProps, "ui" | "request" | "press" | "view">

/** The button of a row: the voucher once booked, else booking. */
const Actions = (props: ActionsProps): ReactElement => {
    const { ui, request, press, view } = props
    const isBooked = request.status === BOOKED
    return (
        <button type="button" className="misa-link" onClick={isBooked ? view : () => press("book")}>
            {ui(isBooked ? "view" : "make")}
        </button>
    )
}

const Line = (props: LineProps): ReactElement => {
    const { ui, row, request } = props
    return (
        <tr data-enter={props.isNew}>
            <td>{day(request.date)}</td>
            <td>
                <button type="button" className="misa-link" onClick={props.open}>
                    {request.orgRefNo}
                </button>
            </td>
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
                <Actions ui={ui} request={request} press={props.press} view={props.view} />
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
    readonly open: (rowId: string) => void
}

/** The table of the requests. */
export const RequestTable = (props: RequestTableProps): ReactElement => {
    const { books, rows } = props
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
                                    press={(jobId) => props.press(row, jobId)}
                                    open={() => props.open(row.id)}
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
