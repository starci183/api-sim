import type { z } from "zod"

/** The schema of a tool's input, every field described. */
export type McpInputSchema<Input = unknown> = z.ZodType<Input>
