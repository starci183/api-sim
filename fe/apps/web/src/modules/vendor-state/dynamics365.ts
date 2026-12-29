import { z } from "zod"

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

const ROW = z.object({
    id: z.string(),
    title: z.string(),
    createdon: z.string(),
    statecode: z.number(),
    statuscode: z.number(),
    columns: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
})

const STATE = z.object({
    organizationName: z.string(),
    environment: z.string(),
    tables: z.object({
        lead: z.array(ROW),
        contact: z.array(ROW),
        account: z.array(ROW),
        opportunity: z.array(ROW),
    }),
})

/** The environment in the vendor's data; nothing for data that is not it. */
export const dynamicsStateOf = (data: unknown): DynamicsStateData | undefined => STATE.safeParse(data).data
