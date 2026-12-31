import { z } from "zod"
import type { McpAboutDelivery, McpAboutRun, McpAboutShop } from "./mcp.contracts"

// What a rule reads of an input; an input of another shape passes on, for the tool's own schema to refuse.
const READ_MAX = 200

/** The shop a call names. */
export const mcpAboutShop: z.ZodType<McpAboutShop> = z.looseObject({
    shop: z.string().max(READ_MAX).optional(),
})

/** The run a call names. */
export const mcpAboutRun: z.ZodType<McpAboutRun> = z.looseObject({ run: z.string().max(READ_MAX) })

/** The delivery a call names. */
export const mcpAboutDelivery: z.ZodType<McpAboutDelivery> = z.looseObject({
    deliveryId: z.string().max(READ_MAX),
})
