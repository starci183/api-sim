import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"
import { money, requestOf } from "./format"
import { SalesTable } from "./sales-table"
import { inShell } from "./shell"

/** The books and what the screen is given. */
interface SalesProps extends DeskSkinProps {
    readonly books: MisaDeskState
}

/** The title, the utilities menu and the greyed button to add. */
const Title = (props: SalesProps): ReactElement => {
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
                <span className="misa-button misa-button--green" data-off="true" title={ui("greyed")}>
                    {ui("add")}
                </span>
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
export const Sales = (props: SalesProps): ReactElement => {
    const { books } = props
    const { ui } = books
    const { rows } = props.props.kind
    const total = money(rows.reduce((sum, row) => sum + (requestOf(books, row.id)?.total ?? 0), 0))
    return inShell(books, props, {
        module: (
            <>
                <Title {...props} />
                <Fragment reason="external: MISA AMIS">
                    <div className="misa-tiles">
                        {["yearRevenue", "totalDue"].map((id) => (
                            <div key={id}>
                                <span>{ui(id)}</span>
                                <b>{total}</b>
                            </div>
                        ))}
                    </div>
                </Fragment>
                <SalesTable {...props} />
                <Fragment reason="external: MISA AMIS">
                    <div className="misa-foot">{ui("count", { count: rows.length })}</div>
                </Fragment>
            </>
        ),
    })
}
