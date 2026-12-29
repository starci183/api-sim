/** The value of one column of a record. */
type DynamicsStateValue = string | number | boolean | null

/** The record a lookup points at. */
export interface DynamicsStateLookup {
    readonly table: string
    readonly id: string
}

/** A user of the environment. */
export interface DynamicsStateUser {
    readonly id: string
    readonly fullname: string
}

/** One record of Dynamics 365 as the desk reads it. */
export interface DynamicsStateRow {
    readonly id: string
    readonly title: string
    readonly createdon: string
    readonly modifiedon: string
    readonly statecode: number
    readonly statuscode: number
    readonly columns: Readonly<Record<string, DynamicsStateValue>>
    /** The lookups by column, as `customerid`. */
    readonly lookups: Readonly<Record<string, DynamicsStateLookup>>
}

/** The four tables a sales desk shows. */
interface DynamicsStateTables {
    readonly [table: string]: ReadonlyArray<DynamicsStateRow>
    readonly lead: ReadonlyArray<DynamicsStateRow>
    readonly contact: ReadonlyArray<DynamicsStateRow>
    readonly account: ReadonlyArray<DynamicsStateRow>
    readonly opportunity: ReadonlyArray<DynamicsStateRow>
}

/** The environment of one shop. */
export interface DynamicsStateData {
    readonly organizationName: string
    readonly environment: string
    /** The id of the organisation's logo, or null. */
    readonly logo: string | null
    /** The app user that calls the API, then the seller. */
    readonly users: ReadonlyArray<DynamicsStateUser>
    readonly tables: DynamicsStateTables
}
