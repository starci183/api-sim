import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type {
    DynamicsReference,
    DynamicsRow,
    DynamicsState,
    DynamicsTable,
    DynamicsValue,
} from "./dynamics365.contracts"
import { badRequest, DYNAMICS_CODE, refusal } from "./dynamics365-answer.policy"
import { tell } from "./dynamics365-event.policy"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"
import { titleOf } from "./dynamics365-value.policy"

/** What a write sets; a lookup of null is cleared. */
export interface DynamicsWrite {
    /** The columns to set. */
    readonly columns: Readonly<Record<string, DynamicsValue>>
    /** The lookups to set or clear. */
    readonly lookups?: Readonly<Record<string, DynamicsReference | null>>
}

/** Who makes a record, and the key it gets. */
export interface DynamicsAuthor {
    /** The acting user. */
    readonly userId: string
    /** The GUID of the new record. */
    readonly id: string
}

/** A record after a write, with the webhooks it caused. */
export interface DynamicsWritten {
    /** The record. */
    readonly row: DynamicsRow
    /** The webhooks queued. */
    readonly deliveryIds: Array<string>
}

const KEPT_CHANGES = 5000
const FIRST_VERSION = 40_100

const queued = (ids: ReadonlyArray<SimulationDeliveryId>): Array<string> =>
    ids.filter((id): id is string => id !== null)

/** The time of a write, to the second, as Dataverse keeps it. */
export const stampOf = (now: Date): string => now.toISOString().replace(/\.\d{3}Z$/, "Z")

/** Puts a record into the change feed. */
export const note = (state: DynamicsState, table: DynamicsTable, id: string, kind: "upsert" | "delete"): void => {
    state.sequence += 1
    state.changes.push({ seq: state.sequence, table, id, kind })
    const dropped = state.changes.splice(0, Math.max(0, state.changes.length - KEPT_CHANGES))
    state.forgotten = dropped.at(-1)?.seq ?? state.forgotten
}

/** The state and status a write leaves, refusing a status that does not belong to the state. */
const statusOf = (
    table: DynamicsTable,
    columns: DynamicsWrite["columns"],
    before: Pick<DynamicsRow, "statecode" | "statuscode">,
): Pick<DynamicsRow, "statecode" | "statuscode"> => {
    const { statuses } = DYNAMICS_TABLES[table]
    const statecode = Number(columns.statecode ?? before.statecode)
    const allowed = statuses[statecode] ?? []
    const kept = allowed.includes(before.statuscode) ? before.statuscode : (allowed[0] ?? before.statuscode)
    const statuscode = Number(columns.statuscode ?? kept)
    if (!allowed.includes(statuscode))
        throw badRequest(
            `${statuscode} is not a valid status code for state code ${statecode}.`,
            DYNAMICS_CODE.argument,
        )
    return { statecode, statuscode }
}

/** Sets the columns and lookups of a write on a record. */
const fill = (row: DynamicsRow, { columns, lookups = {} }: DynamicsWrite): void => {
    for (const [name, value] of Object.entries(columns)) {
        if (name !== "statecode" && name !== "statuscode") row.columns[name] = value
    }
    for (const [name, value] of Object.entries(lookups)) {
        if (name === "ownerid") row.ownerid = value?.id ?? row.ownerid
        else if (value) row.lookups[name] = value
        else delete row.lookups[name]
    }
}

/** Makes a record and sends its `Create`. */
export const createRow = (
    context: SimulationContext<DynamicsState>,
    table: DynamicsTable,
    write: DynamicsWrite,
    by: DynamicsAuthor,
): DynamicsWritten => {
    const { state } = context
    if (state.tables[table].some((row) => row.id === by.id))
        throw refusal(412, DYNAMICS_CODE.duplicate, "A record with matching key values already exists.")
    const at = stampOf(context.now())
    const first = DYNAMICS_TABLES[table].statuses[0]?.[0] ?? 1
    const row: DynamicsRow = {
        title: "",
        id: by.id,
        version: context.nextNumber("version", FIRST_VERSION),
        createdon: at,
        modifiedon: at,
        ...statusOf(table, write.columns, { statecode: 0, statuscode: first }),
        ownerid: by.userId,
        columns: {},
        lookups: {},
    }
    fill(row, write)
    row.title = titleOf(row)
    state.tables[table].push(row)
    note(state, table, row.id, "upsert")
    const sent = tell(context, { message: "Create", table, row, changed: [], userId: by.userId })
    return { row, deliveryIds: queued([sent]) }
}

/** Writes a record and sends its `Update`, and `Win` or `Lose` when it closes an opportunity. */
export const updateRow = (
    context: SimulationContext<DynamicsState>,
    table: DynamicsTable,
    row: DynamicsRow,
    write: DynamicsWrite,
    userId: string,
): DynamicsWritten => {
    const was = row.statecode
    Object.assign(row, statusOf(table, write.columns, row))
    fill(row, write)
    row.title = titleOf(row)
    row.version = context.nextNumber("version", FIRST_VERSION)
    row.modifiedon = stampOf(context.now())
    row.modifiedby = userId
    note(context.state, table, row.id, "upsert")
    const changed = [...Object.keys(write.columns), ...Object.keys(write.lookups ?? {})]
    const sent = [tell(context, { message: "Update", table, row, changed, userId })]
    if (table === "opportunity" && was === 0 && row.statecode !== 0) {
        const message = row.statecode === 1 ? "Win" : "Lose"
        sent.push(tell(context, { message, table, row, changed, userId }))
    }
    return { row, deliveryIds: queued(sent) }
}

/** Takes the lookups that pointed at a deleted record off their records. */
const unlink = (context: SimulationContext<DynamicsState>, table: DynamicsTable, id: string): void => {
    for (const info of Object.values(DYNAMICS_TABLES)) {
        for (const row of context.state.tables[info.name]) {
            const gone = Object.entries(row.lookups).filter(([, to]) => to.table === table && to.id === id)
            if (gone.length === 0) continue
            for (const [name] of gone) delete row.lookups[name]
            row.version = context.nextNumber("version", FIRST_VERSION)
            note(context.state, info.name, row.id, "upsert")
        }
    }
}

/** Deletes a record and sends its `Delete`. */
export const deleteRow = (
    context: SimulationContext<DynamicsState>,
    table: DynamicsTable,
    row: DynamicsRow,
    userId: string,
): DynamicsWritten => {
    const { state } = context
    state.tables[table] = state.tables[table].filter((candidate) => candidate !== row)
    note(state, table, row.id, "delete")
    unlink(context, table, row.id)
    const sent = tell(context, { message: "Delete", table, row, changed: [], userId })
    return { row, deliveryIds: queued([sent]) }
}
