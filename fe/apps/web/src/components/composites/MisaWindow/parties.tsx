import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"
import { money } from "./format"
import { NoData, RowJobs } from "./pieces"
import { inShell } from "./shell"

/** The books, what the screen is given, and what lies over it. */
interface PartiesProps extends DeskSkinProps {
    readonly books: MisaDeskState
    readonly over?: ReactElement
}

/** The customers, or the goods and services, of the books. */
export const Parties = (props: PartiesProps): ReactElement => {
    const { books, on } = props
    const { ui, data } = books
    const { kind } = props.props
    const isItems = kind.id === "items"
    const entries = isItems ? data.items : data.customers
    const add = (): void => on.ask(isItems ? "misa.add-item" : "misa.add-customer", { name: "" })
    return inShell(books, props, {
        over: props.over,
        module: (
            <Fragment reason="external: MISA AMIS">
                <div className="misa-title">
                    <h1>{ui(isItems ? "tab_items" : "tab_customers")}</h1>
                    <span className="misa-grow" />
                    <button type="button" className="misa-button misa-button--green" onClick={add}>
                        {ui("add")}
                    </button>
                </div>
                <div className="misa-table" data-rows="entries">
                    <table>
                        <thead>
                            <tr>
                                <th>{ui("c_ref")}</th>
                                <th>{ui("c_name")}</th>
                                <th>{ui(isItems ? "c_unit" : "c_phone")}</th>
                                {isItems ? <th className="misa-num">{ui("c_price")}</th> : null}
                                <th>{ui("c_action")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {kind.rows.map((row) => {
                                const entry = entries.find((each) => each.id === row.id)
                                if (entry === undefined) return null
                                return (
                                    <tr key={row.id} data-enter={props.props.newRowIds.includes(row.id) || undefined}>
                                        <td data-cell="code">{entry.code}</td>
                                        <td data-cell="name">
                                            <button
                                                type="button"
                                                className="misa-name misa-cover"
                                                onClick={() => on.openRow(row.id)}
                                            >
                                                {entry.name}
                                            </button>
                                        </td>
                                        <td data-cell="more">{isItems ? entry.unit : entry.phone}</td>
                                        {isItems ? (
                                            <td className="misa-num" data-cell="total">
                                                {money(entry.price)}
                                            </td>
                                        ) : null}
                                        <td className="misa-wide" data-cell="job">
                                            <RowJobs row={row} press={on.press} />
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {kind.rows.length === 0 ? <NoData label={ui("empty")} /> : null}
                </div>
                <div className="misa-foot">{ui("count", { count: kind.rows.length })}</div>
            </Fragment>
        ),
    })
}
