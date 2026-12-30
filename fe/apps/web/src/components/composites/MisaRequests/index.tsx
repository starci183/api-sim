import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskRow, DeskSkinProps, MisaDeskState, MisaRequestRecord } from "@/modules/types"
import { MisaRequestsFilters, MisaRequestsPopups, MisaRequestsTable, type Filter } from "./component"

/** The record a row stands for: a voucher's row has its request's id behind `v:`. */
const requestOf = (state: MisaDeskState, rowId: string): MisaRequestRecord | undefined =>
    state.data.requests.find((request) => request.id === rowId.replace(/^v:/, ""))

const BOOKED = 1
const ALL: Filter = { type: "", state: "" }

/** The books and what the screen is given. */
interface MisaRequestsProps extends DeskSkinProps {
    readonly books: MisaDeskState
}

const bookedIds = (books: MisaDeskState): ReadonlyArray<string> =>
    books.data.requests.filter((request) => request.status === BOOKED).map((request) => request.id)

/** The requests the app sent, waiting for the accountant. */
export const MisaRequests = (props: MisaRequestsProps): ReactElement => {
    const { books, on } = props
    const { ui } = books
    const [chosen, setChosen] = useState<Filter>(ALL)
    const [applied, setApplied] = useState<Filter>(ALL)
    const [booking, setBooking] = useState("")
    const [seen, setSeen] = useState(() => new Set(bookedIds(books)))
    const rows = props.props.kind.rows.filter((row) => {
        const type = String(requestOf(books, row.id)?.voucherType)
        return (applied.type === "" || type === applied.type) && (applied.state === "" || row.tone === applied.state)
    })
    const press = (row: DeskRow, jobId: string): void => {
        const job = row.jobs.find((each) => each.id === jobId)
        if (job === undefined) return
        if (jobId === "book") {
            setBooking(row.id)
        }
        on.press(row.id, job)
    }
    const view = (rowId: string): void => {
        on.openKind("vouchers")
        on.openRow(`v:${rowId}`)
    }
    return (
        <Fragment reason="external: MISA AMIS">
            <section className="misa-full">
                <div className="misa-head">
                    <h2>{ui("requests")}</h2>
                    <span className="misa-input misa-input--app">{ui("app")}</span>
                    <span className="misa-grow" />
                    <button
                        type="button"
                        className="misa-x misa-narrow"
                        aria-label={ui("connectData")}
                        onClick={() => on.go("connect")}
                    >
                        <MisaGlyph name="gear" />
                    </button>
                    <MisaClose label={ui("close")} close={() => on.openKind("vouchers")} />
                </div>
                <MisaRequestsFilters
                    ui={ui}
                    chosen={chosen}
                    choose={setChosen}
                    apply={() => setApplied(chosen)}
                    openConnect={() => on.go("connect")}
                />
                <MisaRequestsTable
                    books={books}
                    rows={rows}
                    newRowIds={props.props.newRowIds}
                    press={press}
                    view={view}
                    open={props.on.openRow}
                />
                <div className="misa-foot">{ui("count", { count: rows.length })}</div>
                <MisaRequestsPopups
                    ui={ui}
                    isBooking={booking !== ""}
                    hasNotice={bookedIds(books).some((id) => !seen.has(id))}
                    closeBooking={() => setBooking("")}
                    closeNotice={() => setSeen(new Set(bookedIds(books)))}
                />
            </section>
        </Fragment>
    )
}
