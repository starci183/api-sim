import { z } from "zod"

/** One transfer, as SePay's data holds it. */
export interface SepayStateTransfer {
    readonly id: number
    readonly accountId: string
    readonly at: string
    readonly amountIn: number
    readonly amountOut: number
    readonly accumulated: number
    readonly content: string
    readonly reference: string
}

/** A bank account, as SePay's data names it. */
interface SepayStateAccount {
    readonly id: string
    readonly accountNumber: string
}

/** The accounts and transfers of one connection, the newest transfer first. */
interface SepayStateBook {
    readonly accounts: ReadonlyArray<SepayStateAccount>
    readonly transactions: ReadonlyArray<SepayStateTransfer>
}

const STATE: z.ZodType<SepayStateBook> = z.object({
    accounts: z.array(z.object({ id: z.string(), accountNumber: z.string() })),
    transactions: z.array(
        z.object({
            id: z.number(),
            accountId: z.string(),
            at: z.string(),
            amountIn: z.number(),
            amountOut: z.number(),
            accumulated: z.number(),
            content: z.string(),
            reference: z.string(),
        }),
    ),
})

/** The book in SePay's data, or nothing until it is read. */
export const sepayBookOf = (data: unknown): SepayStateBook | undefined => STATE.safeParse(data).data
