import { z } from "zod"

/** One voucher the app asked MISA AMIS to make, as the desk shows it. */
export interface MisaStateRequest {
    readonly id: string
    readonly orgRefNo: string
    readonly voucherType: number
    /** 0 not booked, 1 booked, 2 being booked, 3 failed. */
    readonly status: number
    readonly refNoFinance: string
    readonly errorMessage: string
    readonly createdAt: string
    /** The total of the voucher in dong, or null where the voucher carries none. */
    readonly amount: number | null
}

const STATE = z.object({
    requests: z.array(
        z.object({
            id: z.string(),
            orgRefNo: z.string(),
            voucherType: z.number(),
            status: z.number(),
            refNoFinance: z.string(),
            errorMessage: z.string(),
            createdAt: z.string(),
            voucher: z.looseObject({ total_amount: z.number().optional() }),
        }),
    ),
})

/** The vouchers in MISA's data, the newest first; undefined until the data is read. */
export const misaRequestsOf = (data: unknown): ReadonlyArray<MisaStateRequest> | undefined =>
    STATE.safeParse(data)
        .data?.requests.map(({ voucher, ...request }) => ({ ...request, amount: voucher.total_amount ?? null }))
        .toReversed()
