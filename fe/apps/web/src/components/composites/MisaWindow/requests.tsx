import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskRow, DeskSkinProps, MisaDeskState } from "@/modules/types"
import { requestOf } from "./format"
import { Close } from "./pieces"
import { Filters, type Filter } from "./requests-filters"
import { Popups } from "./requests-popups"
import { RequestTable } from "./requests-table"

const BOOKED = 1
const ALL: Filter = { type: "", state: "" }

/** The books and what the screen is given. */
interface RequestsProps extends DeskSkinProps {
    readonly books: MisaDeskState
}

const bookedIds = (books: MisaDeskState): ReadonlyArray<string> =>
    books.data.requests.filter((request) => request.status === BOOKED).map((request) => request.id)

/** The requests the app sent, waiting for the accountant. */
export const Requests = (props: RequestsProps): ReactElement => {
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
                    <Close label={ui("close")} close={() => on.openKind("vouchers")} />
                </div>
                <Filters
                    ui={ui}
                    chosen={chosen}
                    choose={setChosen}
                    apply={() => setApplied(chosen)}
                    openConnect={() => on.go("connect")}
                />
                <RequestTable
                    books={books}
                    rows={rows}
                    newRowIds={props.props.newRowIds}
                    press={press}
                    view={view}
                    open={props.on.openRow}
                />
                <div className="misa-foot">{ui("count", { count: rows.length })}</div>
                <Popups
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
