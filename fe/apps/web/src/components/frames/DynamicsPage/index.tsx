import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DynamicsCommands } from "@/components/composites/DynamicsCommands"
import { DynamicsGrid } from "@/components/composites/DynamicsGrid"
import { DynamicsMap } from "@/components/composites/DynamicsMap"
import { DynamicsSheet } from "@/components/composites/DynamicsSheet"
import { shopPictureUrl } from "@/modules/config"
import type { DeskSkinProps, DynamicsTable } from "@/modules/types"

/** What a skin's screen is given. */
type DynamicsPageProps = Readonly<DeskSkinProps>

/** The kinds of the desk that are tables of Sales Hub. */
const TABLES: ReadonlyArray<DynamicsTable> = ["lead", "contact", "account", "opportunity"]

/** Sales Hub: the grid of a table, or one record with the list beside it. */
export const DynamicsPage = (props: DynamicsPageProps): ReactElement | null => {
    const { desk, say, kind, row, newRowIds } = props.props
    const table = TABLES.find((each) => each === kind.id)
    if (desk.state?.vendor !== "dynamics365" || table === undefined) return null
    const { data, shown } = desk.state
    const records = data.tables[table]
    const record = records.find((each) => each.id === row?.id)
    const open = record !== undefined && row !== null ? { row, record } : null
    const isClosed = (table === "lead" || table === "opportunity") && (open?.record.statecode ?? 0) !== 0
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div className="dynamics">
                <div className="dynamics-top" data-status-bar="light">
                    {data.logo === null ? null : (
                        <img className="dynamics-logo" src={shopPictureUrl(data.logo)} alt={data.organizationName} />
                    )}
                    <strong>{say("app.app")}</strong>
                    <span className="dynamics-hub">{say("app.hub")}</span>
                </div>
                <div className="dynamics-body">
                    <DynamicsMap say={say} section={table} onSection={props.on.openKind} />
                    <main className="dynamics-main">
                        {isClosed ? (
                            <div className="dynamics-banner">{`${say("app.readOnly")}: ${shown[open?.record.id ?? ""]?.reason ?? ""}`}</div>
                        ) : null}
                        <DynamicsCommands
                            screen={props}
                            table={table}
                            open={open === null ? null : { id: open.record.id, jobs: open.row.jobs }}
                        />
                        {open === null ? (
                            <DynamicsGrid
                                say={say}
                                table={table}
                                rows={kind.rows}
                                records={records}
                                shown={shown}
                                newRowIds={newRowIds}
                                onOpen={props.on.openRow}
                            />
                        ) : (
                            <div className="dynamics-record">
                                <ul className="dynamics-card dynamics-list">
                                    {kind.rows.map((each) => (
                                        <li key={each.id} data-on={each.id === open.record.id}>
                                            <button type="button" onClick={() => props.on.openRow(each.id)}>
                                                <b>{each.title}</b>
                                                <small>{shown[each.id]?.reason}</small>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <DynamicsSheet
                                    data={data}
                                    say={say}
                                    table={table}
                                    {...open}
                                    shown={shown[open.record.id] ?? {}}
                                />
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </Fragment>
    )
}
