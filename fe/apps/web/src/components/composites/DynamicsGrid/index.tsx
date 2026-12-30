import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskWords, DynamicsStateRow, DynamicsTable } from "@/modules/types"

/** The view of one table: its records and the words of its headings. */
interface DynamicsGridProps {
    readonly say: DeskWords
    readonly table: DynamicsTable
    readonly rows: ReadonlyArray<DeskRow>
    readonly records: ReadonlyArray<DynamicsStateRow>
    /** What the screens write, by record id and column. */
    readonly shown: Readonly<Record<string, Readonly<Record<string, string>>>>
    readonly newRowIds: ReadonlyArray<string>
    readonly onOpen: (rowId: string) => void
}

/** A column after the name: the word of the heading and the column of the record. */
type Column = readonly [string, string]

/** The columns after the name, by table. */
const COLUMNS: Readonly<Record<DynamicsTable, ReadonlyArray<Column>>> = {
    lead: [
        ["topic", "subject"],
        ["company", "companyname"],
    ],
    contact: [
        ["email", "emailaddress1"],
        ["phone", "telephone1"],
    ],
    account: [
        ["phone", "telephone1"],
        ["city", "address1_city"],
    ],
    opportunity: [["estimated", "estimatedvalue"]],
}

/** What the name column holds: a lead is listed by its person, the rest by their title. */
const nameOf = (table: DynamicsTable, row: DeskRow, record: DynamicsStateRow | undefined): string => {
    if (table !== "lead") return row.title
    const person = [record?.columns.firstname, record?.columns.lastname].filter(Boolean).join(" ")
    return person === "" ? row.title : person
}

/** The grid of a view; a record that just arrived comes in. */
export const DynamicsGrid = (props: DynamicsGridProps): ReactElement => {
    const { say, table, rows } = props
    const columns = COLUMNS[table]
    const recordOf = (row: DeskRow) => props.records.find((each) => each.id === row.id)
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <section className="dynamics-card dynamics-grid">
                <h2>{say(`app.view_${table}`)}</h2>
                {rows.length === 0 ? (
                    <p className="dynamics-empty">{say("app.nothing")}</p>
                ) : (
                    <ul>
                        <li data-head="true">
                            <span>{say("app.name")}</span>
                            {columns.map(([word]) => (
                                <span key={word}>{say(`app.${word}`)}</span>
                            ))}
                            <span>{say("app.reason")}</span>
                        </li>
                        {rows.map((row) => (
                            <li key={row.id} data-enter={props.newRowIds.includes(row.id)}>
                                <button type="button" onClick={() => props.onOpen(row.id)}>
                                    {nameOf(table, row, recordOf(row))}
                                </button>
                                {columns.map(([word, column]) => (
                                    <span key={word}>
                                        {props.shown[row.id]?.[column] ??
                                            String(recordOf(row)?.columns[column] ?? "---")}
                                    </span>
                                ))}
                                <span>{props.shown[row.id]?.reason}</span>
                            </li>
                        ))}
                    </ul>
                )}
                <p className="dynamics-foot">{`${say("app.rows")}: ${String(rows.length)}`}</p>
            </section>
        </Fragment>
    )
}
