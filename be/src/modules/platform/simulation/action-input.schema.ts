import { z } from "zod"

/** The schema of an action's input. */
export type ActionInputSchema = z.ZodType

/** The input of an action that takes nothing. */
export const noActionInput: z.ZodType<Record<string, unknown>> = z.object({})
