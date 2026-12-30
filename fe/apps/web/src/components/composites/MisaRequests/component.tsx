import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import { MisaTable, MisaTableEmpty } from "@/components/branches/MisaTable"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import { MisaFigure } from "@/components/leaves/MisaFigure"
import type { DeskRow, MisaDeskState, MisaRequestRecord } from "@/modules/types"

/** The record a row stands for: a voucher's row has its request's id behind `v:`. */
const requestOf = (state: MisaDeskState, rowId: string): MisaRequestRecord | undefined =>
    state.data.requests.find((request) => request.id === rowId.replace(/^v:/, ""))

const TYPES = [13, 20, 11, 5, 1]

/** The statuses of the filter, each with the tone its rows carry. */
const STATES: ReadonlyArray<readonly [string, string]> = [
    ["waiting", "warning"],
    ["booked", "success"],
    ["failed", "danger"],
]

/** The accountant's choices above the list; the list takes them when the button is pressed. */
export interface Filter {
    readonly type: string
    readonly state: string
}

/** What is chosen, and what the button and the link do. */
interface MisaRequestsFiltersProps {
    readonly ui: MisaDeskState["ui"]
    readonly chosen: Filter
    readonly choose: (filter: Filter) => void
    readonly apply: () => void
    readonly openConnect: () => void
}

/** The row of choices above the requests. */
export const MisaRequestsFilters = (props: MisaRequestsFiltersProps): ReactElement => {
    const { ui, chosen } = props
    const [isOpen, setIsOpen] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <button
                type="button"
                className="misa-fold misa-narrow"
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
            >
                {ui("filters")}
                <MisaGlyph name="caret" />
            </button>
            <div className="misa-filters" data-open={isOpen}>
                <label className="misa-field">
                    <span>{ui("type")} *</span>
                    <select value={chosen.type} onChange={(e) => props.choose({ ...chosen, type: e.target.value })}>
                        <option value="">{ui("all")}</option>
                        {TYPES.map((type) => (
                            <option key={type} value={String(type)}>
                                {ui(`type_${type}`)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="misa-field">
                    <span>{ui("state")} *</span>
                    <select value={chosen.state} onChange={(e) => props.choose({ ...chosen, state: e.target.value })}>
                        <option value="">{ui("all")}</option>
                        {STATES.map(([state, tone]) => (
                            <option key={state} value={tone}>
                                {ui(`state_${state}`)}
                            </option>
                        ))}
                    </select>
                </label>
                <button type="button" className="misa-button misa-button--green" onClick={props.apply}>
                    {ui("fetch")}
                </button>
                <span className="misa-grow" />
                <button type="button" className="misa-link misa-wide" onClick={props.openConnect}>
                    <MisaGlyph name="gear" />
                    {ui("connectData")}
                </button>
            </div>
        </Fragment>
    )
}

/** Which of the two is up, and how each is put away. */
interface MisaRequestsPopupsProps {
    readonly ui: MisaDeskState["ui"]
    readonly isBooking: boolean
    readonly hasNotice: boolean
    readonly closeBooking: () => void
    readonly closeNotice: () => void
}

/** The dialog while a booking is made, then the notice that says it is done. */
export const MisaRequestsPopups = (props: MisaRequestsPopupsProps): ReactElement => {
    const { ui } = props
    return (
        <Fragment reason="external: MISA AMIS">
            {props.isBooking ? (
                <div className="misa-veil">
                    <dialog open className="misa-dialog">
                        <div className="misa-dialog__title">
                            <MisaGlyph name="warning" />
                            <b>{ui("bookingTitle")}</b>
                        </div>
                        <p>{ui("bookingText")}</p>
                        <button type="button" className="misa-button misa-button--green" onClick={props.closeBooking}>
                            {ui("close")}
                        </button>
                    </dialog>
                </div>
            ) : null}
            {!props.isBooking && props.hasNotice ? (
                <aside className="misa-notices" aria-live="polite">
                    <div className="misa-notices__head">
                        <b>{ui("notices")}</b>
                        <MisaClose label={ui("close")} close={props.closeNotice} />
                    </div>
                    <p className="misa-note">{ui("noticeText")}</p>
                    <button type="button" className="misa-button misa-narrow" onClick={props.closeNotice}>
                        {ui("close")}
                    </button>
                </aside>
            ) : null}
        </Fragment>
    )
}

const BOOKED = 1
const HEADS: ReadonlyArray<readonly [string, string]> = [
    ["c_date", ""],
    ["c_origin", ""],
    ["c_type", ""],
    ["c_code", ""],
    ["c_customer", ""],
    ["c_state", ""],
    ["c_action", ""],
]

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
        <button
            type="button"
            className="misa-link"
            data-done={isBooked}
            onClick={isBooked ? view : () => press("book")}
        >
            {ui(isBooked ? "view" : "make")}
        </button>
    )
}

const Line = (props: LineProps): ReactElement => {
    const { ui, row, request } = props
    return (
        <tr data-enter={props.isNew || undefined}>
            <td data-cell="date">
                <MisaFigure value={request.date} />
            </td>
            <td data-cell="number">
                <button type="button" className="misa-link" onClick={props.open}>
                    {request.orgRefNo}
                </button>
            </td>
            <td data-cell="type">{ui(`type_${request.voucherType}`)}</td>
            <td data-cell="code">{request.customerCode}</td>
            <td data-cell="name">{request.customerName}</td>
            <td data-cell="state">
                <span className="misa-status" data-tone={row.tone}>
                    {row.status}
                </span>
                {row.note === "" ? null : <span className="misa-why">{row.note}</span>}
            </td>
            <td className="misa-action" data-cell="job">
                <Actions ui={ui} request={request} press={props.press} view={props.view} />
            </td>
        </tr>
    )
}

/** The rows on show and what pressing on them does. */
interface MisaRequestsTableProps {
    readonly books: MisaDeskState
    readonly rows: ReadonlyArray<DeskRow>
    readonly newRowIds: ReadonlyArray<string>
    readonly press: (row: DeskRow, jobId: string) => void
    readonly view: (rowId: string) => void
    readonly open: (rowId: string) => void
}

/** The table of the requests. */
export const MisaRequestsTable = (props: MisaRequestsTableProps): ReactElement => {
    const { books, rows } = props
    return (
        <Fragment reason="external: MISA AMIS">
            <MisaTable
                name="requests"
                ui={books.ui}
                heads={HEADS}
                body={rows.map((row) => {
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
                after={rows.length === 0 ? <MisaTableEmpty label={books.ui("empty")} /> : null}
            />
        </Fragment>
    )
}
