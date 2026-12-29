import { z } from "zod"
import type { CreatedMcpKey, McpKey, McpKeyPage, McpKeyRevoked } from "@/modules/types"

const fields = {
    id: z.string(),
    name: z.string(),
    createdAt: z.string(),
    lastUsedAt: z.string().nullable(),
    revokedAt: z.string().nullable(),
    expiresAt: z.string().nullable(),
}

/** A key just made, with its text. */
export const createdMcpKey: z.ZodType<CreatedMcpKey> = z.object({ ...fields, key: z.string() })

/** A page of keys. */
export const mcpKeyPage: z.ZodType<McpKeyPage> = z.object({
    items: z.array(z.object(fields) satisfies z.ZodType<McpKey>),
    nextCursor: z.string().nullable(),
})

/** The plain yes of a revocation. */
export const mcpKeyRevoked: z.ZodType<McpKeyRevoked> = z.object({ status: z.literal("ok") })
