import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { DynamicsRow, DynamicsState, DynamicsTable } from "./dynamics365.contracts"
import { DYNAMICS_TABLES, lookupColumns } from "./dynamics365-table.policy"
import { guidOf, typeOf, valueOf } from "./dynamics365-value.policy"

/** The messages a webhook step can be registered on, and the two a closed opportunity sends. */
export type DynamicsMessage = "Create" | "Update" | "Delete" | "Win" | "Lose"

/** What happened to one record. */
export interface DynamicsHappening {
    /** The message. */
    readonly message: DynamicsMessage
    /** The table. */
    readonly table: DynamicsTable
    /** The record. */
    readonly row: DynamicsRow
    /** The columns that were written; read for an Update. */
    readonly changed: ReadonlyArray<string>
    /** Who did it. */
    readonly userId: string
}

const CONTRACTS = "http://schemas.microsoft.com/xrm/2011/Contracts"

/** Where the made-up environment lives, as the `x-ms-dynamics-organization` header names it. */
export const environmentDomain = ({ environment }: DynamicsState): string => `${environment}.crm.dynamics.com`

const date = (iso: string): string => `/Date(${Date.parse(iso)})/`

const typed = (type: string, members: Record<string, unknown>): Record<string, unknown> => ({
    __type: `${type}:${CONTRACTS}`,
    ...members,
})

const reference = (table: string, id: string): Record<string, unknown> =>
    typed("EntityReference", { Id: id, LogicalName: table, KeyAttributes: [], Name: null, RowVersion: null })

/** A column as the execution context writes it: choices, money and lookups are objects. */
const attributeOf = (table: DynamicsTable, row: DynamicsRow, name: string): unknown => {
    const info = DYNAMICS_TABLES[table]
    if (name === "ownerid") return reference("systemuser", row.ownerid)
    const lookup = row.lookups[name]
    if (lookup) return reference(lookup.table, lookup.id)
    if (lookupColumns(info).includes(name)) return null
    const value = valueOf(info, row, name)
    if (value === null) return null
    const type = typeOf(info, name)
    if (type === "choice") return typed("OptionSetValue", { Value: value })
    if (type === "money") return typed("Money", { Value: value })
    return type === "datetime" || type === "date" ? date(String(value)) : value
}

/** The columns a new record carries: everything it has a value for. */
export const filledColumns = (table: DynamicsTable, row: DynamicsRow): Array<string> => [
    ...Object.keys(DYNAMICS_TABLES[table].columns).filter(
        (name) => valueOf(DYNAMICS_TABLES[table], row, name) !== null,
    ),
    ...Object.keys(row.lookups),
    "ownerid",
]

const targetOf = ({ message, table, row, changed, userId }: DynamicsHappening): unknown => {
    if (message === "Delete") return reference(table, row.id)
    const key = DYNAMICS_TABLES[table].key
    const columns = message === "Create" ? filledColumns(table, row) : changed
    const names = [...new Set([...columns, key, "modifiedon"])]
    return typed("Entity", {
        LogicalName: table,
        Id: row.id,
        Attributes: [
            ...names.map((name) => ({ key: name, value: name === key ? row.id : attributeOf(table, row, name) })),
            { key: "modifiedby", value: reference("systemuser", userId) },
        ],
        EntityState: null,
        FormattedValues: [],
        KeyAttributes: [],
        RelatedEntities: [],
        RowVersion: null,
    })
}

/** The `RemoteExecutionContext` of one thing that happened. */
const bodyOf = (context: SimulationContext<DynamicsState>, happening: DynamicsHappening, correlation: string) => {
    const { state } = context
    const { message, table, row, userId } = happening
    return {
        BusinessUnitId: state.businessUnitId,
        CorrelationId: correlation,
        Depth: 1,
        InitiatingUserId: userId,
        UserId: userId,
        MessageName: message,
        Mode: 1,
        Stage: 40,
        IsExecutingOffline: false,
        IsInTransaction: false,
        IsOfflinePlayback: false,
        IsolationMode: 1,
        OperationCreatedOn: date(context.now().toISOString()),
        OperationId: guidOf(context.randomHex(32)),
        OrganizationId: state.organizationId,
        OrganizationName: state.environment,
        PrimaryEntityId: row.id,
        PrimaryEntityName: table,
        SecondaryEntityName: "none",
        RequestId: null,
        InputParameters: [{ key: "Target", value: targetOf(happening) }],
        OutputParameters: [],
        OwningExtension: reference("sdkmessageprocessingstep", state.organizationId),
        ParentContext: null,
        PreEntityImages: [],
        PostEntityImages: [],
        SharedVariables: [],
    }
}

/** The step toggle of the settings that carries each message. */
const TOGGLE: Readonly<Record<DynamicsMessage, string>> = {
    Create: "onCreate",
    Update: "onUpdate",
    Delete: "onDelete",
    Win: "onUpdate",
    Lose: "onUpdate",
}

/** The address a try goes to: with a WebhookKey or a query string the secret travels in it. */
export const hookAddress = (url: string, values: Readonly<Record<string, string>>): string => {
    const { webhookAuth, webhookAuthName = "", webhookKey = "" } = values
    if (webhookAuth === "HttpHeader" || !URL.canParse(url)) return url
    const address = new URL(url)
    address.searchParams.append(webhookAuth === "HttpQueryString" ? webhookAuthName : "code", webhookKey)
    return address.toString()
}

/** Queues the webhook of the registered step; nothing without an address or with the step off. */
export const tell = (context: SimulationContext<DynamicsState>, happening: DynamicsHappening): SimulationDeliveryId => {
    const { webhookUrl, values } = context.settings
    if (!webhookUrl || values[TOGGLE[happening.message]] !== "true") return null
    const correlation = guidOf(context.randomHex(32))
    return context.emit({
        type: `${happening.message}.${happening.table}`,
        payload: bodyOf(context, happening, correlation),
        url: hookAddress(webhookUrl, values),
        headers: {
            "x-ms-dynamics-organization": environmentDomain(context.state),
            "x-ms-dynamics-entity-name": happening.table,
            "x-ms-dynamics-request-name": happening.message,
            "x-ms-correlation-request-id": correlation,
        },
    })
}
