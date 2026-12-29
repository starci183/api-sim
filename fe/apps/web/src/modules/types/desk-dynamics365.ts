/** The value of one column of a record. */
type DynamicsStateValue = string | number | boolean | null

/** One record of Dynamics 365 as the desk reads it. */
export interface DynamicsStateRow {
    readonly id: string
    readonly title: string
    readonly createdon: string
    readonly statecode: number
    readonly statuscode: number
    readonly columns: Readonly<Record<string, DynamicsStateValue>>
}

/** The four tables a sales desk shows. */
interface DynamicsStateTables {
    readonly lead: ReadonlyArray<DynamicsStateRow>
    readonly contact: ReadonlyArray<DynamicsStateRow>
    readonly account: ReadonlyArray<DynamicsStateRow>
    readonly opportunity: ReadonlyArray<DynamicsStateRow>
}

/** The environment of one shop. */
export interface DynamicsStateData {
    readonly organizationName: string
    readonly environment: string
    readonly tables: DynamicsStateTables
}
