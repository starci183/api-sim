import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DynamicsGrid } from "@/components/composites/DynamicsGrid"
import { DynamicsMap } from "@/components/composites/DynamicsMap"
import { DynamicsSheet } from "@/components/composites/DynamicsSheet"
import type { DeskSkinProps } from "@/modules/types"
import { commandsOf, type DynamicsCommand } from "./commands"
import "./dynamics.fragment.css"

/** What a skin's screen is given. */
type DynamicsPageProps = Readonly<DeskSkinProps>

/** The action that "+ New" opens for a table; none for opportunities, which come from a lead. */
const NEW_ACTIONS: Readonly<Record<string, string>> = {
    lead: "dynamics365.web-lead",
    contact: "dynamics365.contact",
    account: "dynamics365.account",
}

/** Sales Hub: the grid of a table, or one record with the list beside it. */
export const DynamicsPage = (props: DynamicsPageProps): ReactElement | null => {
    const { desk, kind, row, newRowIds } = props.props
    if (desk.state?.vendor !== "dynamics365") return null
    const { data, words, shown } = desk.state
    const table = kind.id
    const records = data.tables[table] ?? []
    const record = records.find((each) => each.id === row?.id)
    const open = record !== undefined && row !== null ? { row, record } : null
    const isClosed = (table === "lead" || table === "opportunity") && (open?.record.statecode ?? 0) !== 0
    const newAction = NEW_ACTIONS[table]
    const added: ReadonlyArray<DynamicsCommand> =
        newAction === undefined
            ? []
            : [{ id: "new", label: words.new ?? "", onPress: () => props.on.ask(newAction, {}) }]
    const commands = open === null ? added : commandsOf(props, open.record.id, open.row.jobs)
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div className="dynamics">
                <div className="dynamics-top">
                    <strong>{words.app}</strong>
                    <span className="dynamics-hub">{words.hub}</span>
                </div>
                <div className="dynamics-body">
                    <DynamicsMap words={words} section={table} onSection={props.on.openKind} />
                    <main className="dynamics-main">
                        {isClosed ? (
                            <div className="dynamics-banner">{`${words.readOnly ?? ""}: ${shown[open?.record.id ?? ""]?.reason ?? ""}`}</div>
                        ) : null}
                        <div className="dynamics-commands">
                            {commands.map((command) => (
                                <button
                                    key={command.id}
                                    type="button"
                                    data-primary={command.isPrimary === true}
                                    disabled={command.onPress === undefined}
                                    onClick={command.onPress}
                                >
                                    {command.label}
                                </button>
                            ))}
                        </div>
                        {open === null ? (
                            <DynamicsGrid
                                words={words}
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
                                    words={words}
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
