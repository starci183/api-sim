import { z } from "zod"
import type { Shop, WorldReport } from "@/modules/types"

const account = z.object({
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

// a declared account keeps no link name, which the older places do
const placeAccount = account.extend({
    handle: z.string().default(""),
    fields: z.record(z.string(), z.string()),
    secrets: z.record(z.string(), z.boolean()).default({}),
})

const bankAccount = z.object({
    id: z.string(),
    bank: z.string(),
    number: z.string(),
    holder: z.string(),
    connection: z.string(),
    balance: z.number(),
})

/** One shop. */
export const shop: z.ZodType<Shop> = z.object({
    id: z.string(),
    name: z.string(),
    accounts: z.object({ facebook: account, zalo: account, tiktok: account, google: account, telegram: account }),
    places: z.record(z.string(), placeAccount),
    bankAccounts: z.array(bankAccount),
})

/** `GET /_sim/shops`. */
export const shops: z.ZodType<Array<Shop>> = z.array(shop)

/** `GET /_sim/world`: saved as it came, so nothing in it is read. */
export const worldFile: z.ZodType<Record<string, unknown>> = z.record(z.string(), z.unknown())

/** The answer of a check or a load. */
export const worldReport: z.ZodType<WorldReport> = z.object({
    ok: z.boolean(),
    problems: z.array(
        z.object({
            at: z.string(),
            code: z.string(),
            message: z.string(),
            values: z.record(z.string(), z.unknown()),
        }),
    ),
    name: z.string(),
    shops: z.array(z.object({ id: z.string(), name: z.string(), isKnown: z.boolean() })),
    people: z.number(),
    posts: z.number(),
    conversations: z.number(),
    transactions: z.number(),
    hasKeys: z.boolean(),
})
