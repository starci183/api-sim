import { z } from "zod"
import type { SignInOptions } from "@/modules/types"

/** The ways into the tool the server offers. */
export const signInOptions: z.ZodType<SignInOptions> = z.object({
    google: z.boolean(),
    signup: z.enum(["open", "allowlist", "closed"]),
})
