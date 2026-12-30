import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DynamicsStateData, DynamicsStateRow } from "@/modules/types"

/** One record, as the middle of Sales Hub shows it. */
interface DynamicsSheetProps {
    readonly data: DynamicsStateData
    readonly words: Readonly<Record<string, string>>
    readonly table: string
    readonly row: DeskRow
    readonly record: DynamicsStateRow
    /** What the screens write for this record, by column. */
    readonly shown: Readonly<Record<string, string>>
}

/** The stages of the sales process, by the words that name them. */
const STAGES: ReadonlyArray<string> = ["qualify", "develop", "propose", "close"]

/** A field of the card: the word of the label and the column. */
type Column = readonly [string, string]

/** The fields of the main card, by table: the word of the label and the column. */
const FIELDS: Readonly<Record<string, ReadonlyArray<Column>>> = {
    lead: [
        ["topic", "subject"],
        ["firstname", "firstname"],
        ["lastname", "lastname"],
        ["jobtitle", "jobtitle"],
        ["phone", "telephone1"],
        ["email", "emailaddress1"],
        ["company", "companyname"],
    ],
    contact: [
        ["firstname", "firstname"],
        ["lastname", "lastname"],
        ["jobtitle", "jobtitle"],
        ["email", "emailaddress1"],
        ["phone", "telephone1"],
    ],
    account: [
        ["accountName", "name"],
        ["phone", "telephone1"],
        ["email", "emailaddress1"],
        ["website", "websiteurl"],
        ["city", "address1_city"],
    ],
    opportunity: [
        ["topic", "name"],
        ["estimated", "estimatedvalue"],
        ["estimatedDate", "estimatedclosedate"],
        ["actual", "actualvalue"],
        ["closedDate", "actualclosedate"],
    ],
}

const initials = (name: string): string =>
    name
        .split(" ")
        .slice(-2)
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase()

/** The names of the records a record looks up. */
const lookedUp = (data: DynamicsStateData, row: DynamicsStateRow): ReadonlyArray<Column> =>
    Object.values(row.lookups).flatMap((lookup): ReadonlyArray<Column> => {
        const found =
            lookup.table === "account" || lookup.table === "contact"
                ? data.tables[lookup.table].find((each) => each.id === lookup.id)
                : undefined
        const word = lookup.table === "account" ? "accountName" : "contactName"
        return found === undefined ? [] : [[word, found.title]]
    })

/** A label over its value. */
interface FieldProps {
    readonly label: string
    readonly value: string
}

const Field = (props: FieldProps): ReactElement => (
    <div className="dynamics-field">
        <span>{props.label}</span>
        <output>{props.value}</output>
    </div>
)

/** The words, and the stage the record stands on. */
interface ProcessProps {
    readonly words: Readonly<Record<string, string>>
    readonly at: number
}

const stateOfStage = (index: number, at: number): string => {
    if (index < at) return "done"
    return index === at ? "now" : "next"
}

/** The process bar: the stages done, the one on show, and the ones to come. */
const Process = (props: ProcessProps): ReactElement => (
    <div className="dynamics-process">
        <b>{props.words.process}</b>
        <ol>
            {STAGES.map((stage, index) => (
                <li key={stage} data-state={stateOfStage(index, props.at)}>
                    {props.words[stage]}
                </li>
            ))}
        </ol>
    </div>
)

/** Where the process stands: a lead on its first stage until it is qualified, an opportunity where its stage says. */
const stageOf = (table: string, row: DynamicsStateRow): number => {
    if (table === "lead") return row.statecode === 1 ? 1 : 0
    return row.statecode === 1 ? STAGES.length : Math.max(1, Number(row.columns.salesstage ?? 0))
}

/** The header card, the process, the fields and the timeline of one record. */
export const DynamicsSheet = (props: DynamicsSheetProps): ReactElement => {
    const { data, words, table, row, record } = props
    // the seller is the last user of the environment; the first is the app that calls the API
    const owner = data.users.at(-1)?.fullname ?? ""
    const person = [record.columns.firstname, record.columns.lastname].filter(Boolean).join(" ")
    const name = table === "lead" && person !== "" ? person : row.title
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div className="dynamics-sheet">
                <header className="dynamics-card dynamics-head">
                    <span className="dynamics-face">{initials(name)}</span>
                    <div>
                        <b>{`${name} ${words.saved ?? ""}`}</b>
                        <small>{words[`one_${table}`]}</small>
                    </div>
                    <Field label={words.status ?? ""} value={props.shown.reason ?? ""} />
                    <Field label={words.owner ?? ""} value={owner} />
                </header>
                {table === "lead" || table === "opportunity" ? (
                    <Process words={words} at={stageOf(table, record)} />
                ) : null}
                <div className="dynamics-columns">
                    <section className="dynamics-card">
                        <h3>{words.summary}</h3>
                        {(FIELDS[table] ?? []).map(([word, column]) => (
                            <Field
                                key={column}
                                label={words[word] ?? ""}
                                value={props.shown[column] ?? String(record.columns[column] ?? "---")}
                            />
                        ))}
                        {lookedUp(data, record).map(([word, name]) => (
                            <Field key={`${word}${name}`} label={words[word] ?? ""} value={name} />
                        ))}
                    </section>
                    <section className="dynamics-card dynamics-time">
                        <h3>{words.timeline}</h3>
                        <ul>
                            {record.modifiedon === record.createdon ? null : (
                                <li>
                                    <span className="dynamics-face">{initials(owner)}</span>
                                    <span>
                                        <small>{`${words.modifiedOn ?? ""}: ${props.shown.modifiedon}`}</small>
                                        {props.shown.reason ?? ""}
                                    </span>
                                </li>
                            )}
                            <li>
                                <span className="dynamics-face">{initials(owner)}</span>
                                <span>
                                    <small>{`${words.createdOn ?? ""}: ${props.shown.createdon}`}</small>
                                    {String(record.columns.description ?? row.title)}
                                </span>
                            </li>
                        </ul>
                    </section>
                </div>
            </div>
        </Fragment>
    )
}
