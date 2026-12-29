import { z } from "zod"
import type { Shop } from "@/modules/types"
import { callSimulation } from "./client"

const profile = z.object({
    name: z.string(),
    logo: z.string().nullable(),
    cover: z.string().nullable(),
    kind: z.string(),
    description: z.string(),
    greeting: z.string(),
    phone: z.string(),
    address: z.string(),
    followers: z.number(),
    verified: z.boolean(),
    handle: z.string(),
})

const shops: z.ZodType<Array<Shop>> = z.array(
    z.object({
        id: z.string(),
        name: z.string(),
        accounts: z.object({ facebook: profile, zalo: profile, tiktok: profile, google: profile, telegram: profile }),
        bankAccounts: z.array(
            z.object({
                id: z.string(),
                bank: z.string(),
                number: z.string(),
                holder: z.string(),
                connection: z.string(),
                balance: z.number(),
            }),
        ),
    }),
)

/** `GET /_sim/shops`: every shop, the first one first. */
export const getShops = (): Promise<ReadonlyArray<Shop>> =>
    callSimulation({ method: "GET", path: "/shops", answer: shops })
