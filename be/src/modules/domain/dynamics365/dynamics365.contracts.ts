/** The four tables the simulator holds, by their logical names. */
export type DynamicsTable = "lead" | "contact" | "account" | "opportunity"

/** A table a lookup can point at: the four held ones and the users. */
export type DynamicsTarget = DynamicsTable | "systemuser"

/** A value of a column as it is kept. */
export type DynamicsValue = string | number | boolean | null

/** The record a lookup points at. */
export interface DynamicsReference {
    /** The logical name of its table. */
    readonly table: DynamicsTarget
    /** Its GUID. */
    readonly id: string
}

/** One record of a table. */
export interface DynamicsRow {
    /** What the screens call the record; no part of the Web API. */
    title: string
    /** The GUID of the record. */
    readonly id: string
    /** The number of its `@odata.etag`; it rises with every write. */
    version: number
    /** ISO 8601 UTC, to the second. */
    readonly createdon: string
    /** ISO 8601 UTC, to the second. */
    modifiedon: string
    /** The state choice. */
    statecode: number
    /** The status choice. */
    statuscode: number
    /** The GUID of the owning user. */
    ownerid: string
    /** The GUID of the user who changed the record last; absent before the first change. */
    modifiedby?: string
    /** The other columns by their logical names. */
    columns: Record<string, DynamicsValue>
    /** The lookups by their logical column names, as `parentcustomerid`. */
    lookups: Record<string, DynamicsReference>
}

/** One line of the change feed. */
export interface DynamicsChange {
    /** Rises by one a change. */
    readonly seq: number
    /** The table of the record. */
    readonly table: DynamicsTable
    /** The GUID of the record. */
    readonly id: string
    /** Whether the record was written or deleted. */
    readonly kind: "upsert" | "delete"
}

/** A token given to the app. */
export interface DynamicsToken {
    /** The bearer value. */
    readonly value: string
    /** ISO 8601 instant it ends. */
    readonly expiresAt: string
}

/** A user of the made-up environment. */
export interface DynamicsUser {
    /** The GUID. */
    readonly id: string
    /** The name. */
    readonly fullname: string
}

/** What the simulator holds for one shop's environment. */
export interface DynamicsState {
    /** The name of the organisation, which is the shop's name. */
    organizationName: string
    /** The first label of the environment's domain: the shop's organization name at Microsoft. */
    environment: string
    /** The id of the organisation's kept logo, or null for none. */
    logo: string | null
    /** GUID of the organisation. */
    readonly organizationId: string
    /** GUID of the one business unit. */
    readonly businessUnitId: string
    /** GUID of the application user the app signs in as. */
    readonly appUserId: string
    /** The users; the first is the seller who acts on the screen. */
    users: Array<DynamicsUser>
    /** The records of each table. */
    tables: Record<DynamicsTable, Array<DynamicsRow>>
    /** The change feed, the oldest first. */
    changes: Array<DynamicsChange>
    /** The number of the last change. */
    sequence: number
    /** Changes up to this number have been forgotten; a delta token before it is refused. */
    forgotten: number
    /** The number of the last change the app has read through change tracking; absent before its first read. */
    deltaRead?: number
    /** The living tokens. */
    tokens: Array<DynamicsToken>
}
