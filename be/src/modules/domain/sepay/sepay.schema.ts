import { z } from "zod"

const AMOUNT_MAX = 1_000_000_000_000
const CONTENT_MAX = 500
const ID_MAX = 50

/** The read body of `POST /_sim/sepay/transfers`, as `SepayTransferInput` with absent fields possibly undefined. */
export interface SepayTransferBody {
    /** Whole VND, above zero. */
    readonly amount: number
    /** The transfer text. */
    readonly content: string
    /** The receiving account; the first one when absent. */
    readonly accountId?: string | undefined
    /** Money in when absent. */
    readonly direction?: "in" | "out" | undefined
}

/** The body of `POST /_sim/sepay/transfers`. */
export const sepayTransferSchema: z.ZodType<SepayTransferBody> = z.strictObject({
    amount: z.number().int().positive().max(AMOUNT_MAX),
    content: z.string().max(CONTENT_MAX),
    accountId: z.string().max(ID_MAX).optional(),
    direction: z.enum(["in", "out"]).optional(),
})
