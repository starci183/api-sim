import { z } from "zod"
import type { DynamicsStateData } from "@/modules/types"

const ROW = z.object({
    id: z.string(),
    title: z.string(),
    createdon: z.string(),
    modifiedon: z.string(),
    lookups: z.record(z.string(), z.object({ table: z.string(), id: z.string() })),
    statecode: z.number(),
    statuscode: z.number(),
    columns: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
})

const STATE = z.object({
    organizationName: z.string(),
    environment: z.string(),
    logo: z.string().nullable(),
    users: z.array(z.object({ id: z.string(), fullname: z.string() })),
    tables: z.object({
        lead: z.array(ROW),
        contact: z.array(ROW),
        account: z.array(ROW),
        opportunity: z.array(ROW),
    }),
})

/** The environment in the vendor's data; nothing for data that is not it. */
export const dynamicsStateOf = (data: unknown): DynamicsStateData | undefined => STATE.safeParse(data).data
