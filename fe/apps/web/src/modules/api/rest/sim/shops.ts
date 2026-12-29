import { z } from "zod"
import type { SimulationShop } from "@/modules/types"
import { callSimulation } from "./client"

const account = z.object({
    name: z.string(),
    logo: z.string().nullable(),
    cover: z.string().nullable(),
    kind: z.string(),
    description: z.string(),
    greeting: z.string(),
    followers: z.number(),
    verified: z.boolean(),
    handle: z.string(),
})

const shops: z.ZodType<Array<SimulationShop>> = z.array(
    z.object({ id: z.string(), name: z.string(), accounts: z.object({ facebook: account }) }),
)

/** `GET /_sim/shops`: every shop, the first one first. */
export const getShops = (): Promise<ReadonlyArray<SimulationShop>> =>
    callSimulation({ method: "GET", path: "/shops", answer: shops })
