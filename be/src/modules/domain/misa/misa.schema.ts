import { z } from "zod"

const TEXT_MAX = 500
const ID_MAX = 100
const LIST_MAX = 1000
const AMOUNT_MAX = 1_000_000_000_000

const id = z.string().min(1).max(ID_MAX)
const name = z.string().trim().min(1).max(TEXT_MAX)

/** A schema that reads a `T`. */
export type MisaReader<T> = z.ZodType<T>

/** One record the app sends: any documented field, kept as it came. */
export type MisaRecord = Readonly<Record<string, unknown>>

// MISA takes many optional fields a record; what the simulator reads of them is checked where it is read
const record = z.looseObject({})

/** What `misaTokenSchema` reads. */
export interface MisaTokenBody {
    /** The access code of the app. */
    readonly access_code: string
    /** The company code the app connected with. */
    readonly org_company_code: string
}

/** The body of `token`. */
export const misaTokenSchema: MisaReader<MisaTokenBody> = z.object({ access_code: id, org_company_code: id })

/** What `misaCompanySchema` reads. */
export interface MisaCompanyBody {
    /** One branch of the company; none for the company itself. */
    readonly branch_id?: string | null | undefined
}

/** The body of `get_company_info`. */
export const misaCompanySchema: MisaReader<MisaCompanyBody> = z.object({ branch_id: id.nullish() })

/** What `misaDictionarySchema` reads. */
export interface MisaDictionaryBody {
    /** Which catalogue. */
    readonly data_type: number
    /** How many to answer. */
    readonly take: number
    /** How many to pass over. */
    readonly skip: number
    /** Only what changed after this time. */
    readonly last_sync_time?: string | null | undefined
}

/** The body of `get_dictionary`. */
export const misaDictionarySchema: MisaReader<MisaDictionaryBody> = z.object({
    data_type: z.number().int(),
    take: z.number().int().positive().max(LIST_MAX).default(LIST_MAX),
    skip: z.number().int().nonnegative().default(0),
    last_sync_time: z.string().max(ID_MAX).nullish(),
})

/** What `misaPageSchema` reads. */
export interface MisaPageBody {
    /** Which list. */
    readonly data_type?: number | undefined
    /** How many to answer. */
    readonly take: number
    /** One warehouse only. */
    readonly stock_id?: string | null | undefined
    /** How many to pass over. */
    readonly skip: number
    /** Only what changed after this time. */
    readonly last_sync_time?: string | null | undefined
}

/** The body of `get_dictionary_delete` and of the debt and stock lists, which take at most 100. */
export const misaPageSchema: MisaReader<MisaPageBody> = z.object({
    data_type: z.number().int().optional(),
    take: z.number().int().positive().max(100).default(100),
    stock_id: z.string().max(ID_MAX).nullish(),
    skip: z.number().int().nonnegative().default(0),
    last_sync_time: z.string().max(ID_MAX).nullish(),
})

/** What `misaSaveDictionarySchema` reads. */
export interface MisaSaveDictionaryBody {
    /** The company code the app connected with. */
    readonly org_company_code: string
    /** The entries to keep. */
    readonly dictionary: ReadonlyArray<MisaRecord>
}

/** The body of `save_dictionary`. */
export const misaSaveDictionarySchema: MisaReader<MisaSaveDictionaryBody> = z.object({
    org_company_code: id,
    dictionary: z.array(record).min(1).max(LIST_MAX),
})

/** What `misaSaveSchema` reads. */
export interface MisaSaveBody {
    /** The company code the app connected with. */
    readonly org_company_code: string
    /** The voucher requests. */
    readonly voucher: ReadonlyArray<MisaRecord>
}

/** The body of `save`. */
export const misaSaveSchema: MisaReader<MisaSaveBody> = z.object({
    org_company_code: id,
    voucher: z.array(record).min(1).max(LIST_MAX),
})

/** One request to delete. */
export interface MisaDeleteItem {
    /** The type of the voucher. */
    readonly voucher_type: number
    /** The id of the request. */
    readonly org_refid: string
}

/** What `misaDeleteSchema` reads. */
export interface MisaDeleteBody {
    /** The company code the app connected with. */
    readonly org_company_code: string
    /** The requests to delete. */
    readonly voucher: ReadonlyArray<MisaDeleteItem>
}

/** The body of `delete`. */
export const misaDeleteSchema: MisaReader<MisaDeleteBody> = z.object({
    org_company_code: id,
    voucher: z
        .array(z.object({ voucher_type: z.number().int(), org_refid: id }))
        .min(1)
        .max(LIST_MAX),
})

/** What `misaStatusSchema` reads. */
export interface MisaStatusBody {
    /** The ids asked about. */
    readonly org_refid: ReadonlyArray<string>
}

/** The body of `get_voucher_request_status`; MISA takes at most fifty ids. */
export const misaStatusSchema: MisaReader<MisaStatusBody> = z.object({ org_refid: z.array(id).min(1).max(50) })

/** What `misaHistorySchema` reads. */
export interface MisaHistoryBody {
    /** The first day. */
    readonly from_date: string
    /** The last day. */
    readonly to_date: string
    /** How many to pass over. */
    readonly skip: number
    /** How many to answer. */
    readonly take: number
}

/** The body of `get_call_back_detail_error`. */
export const misaHistorySchema: MisaReader<MisaHistoryBody> = z.object({
    from_date: id,
    to_date: id,
    skip: z.number().int().nonnegative().default(0),
    take: z.number().int().positive().max(LIST_MAX).default(100),
})

const orgRefid = id.meta({ description: "A voucher request the app sent.", "x-sim-source": "requests" })
const customerId = id.meta({ description: "A customer or supplier in the books.", "x-sim-source": "objects" })
const itemId = id.meta({ description: "An item in the books.", "x-sim-source": "items" })
const phone = z.string().max(ID_MAX).optional().meta({ description: "A made-up phone number." })
const price = z.number().int().nonnegative().max(AMOUNT_MAX).optional().meta({ description: "The sale price, VND." })

/** What `misaBookSchema` reads. */
export interface MisaBookBody {
    /** The id of the voucher request. */
    readonly orgRefid: string
}

/** The body of `book` and `unbook`. */
export const misaBookSchema: MisaReader<MisaBookBody> = z.strictObject({ orgRefid })

/** What `misaFailSchema` reads. */
export interface MisaFailBody {
    /** The id of the voucher request. */
    readonly orgRefid: string
    /** Why it could not be booked. */
    readonly reason?: string | undefined
}

/** The body of `fail-booking`. */
export const misaFailSchema: MisaReader<MisaFailBody> = z.strictObject({
    orgRefid,
    reason: z.string().max(TEXT_MAX).optional().meta({ description: "Why it could not be booked." }),
})

/** What `misaAddCustomerSchema` reads. */
export interface MisaAddCustomerBody {
    /** The name. */
    readonly name: string
    /** A made-up phone number. */
    readonly phone?: string | undefined
}

/** The body of `add-customer`. */
export const misaAddCustomerSchema: MisaReader<MisaAddCustomerBody> = z.strictObject({
    name: name.meta({ description: "The invented name of the new customer." }),
    phone,
})

/** What `misaAddBankAccountSchema` reads. */
export interface MisaAddBankAccountBody {
    /** The account number. */
    readonly number: string
    /** The bank. */
    readonly bankName: string
    /** Who holds it; the company of the books when left out. */
    readonly holder?: string | undefined
    /** The branch of the bank. */
    readonly branchName?: string | undefined
}

/** The body of `add-bank-account`. */
export const misaAddBankAccountSchema: MisaReader<MisaAddBankAccountBody> = z.strictObject({
    number: id.meta({ description: "A made-up account number." }),
    bankName: name.meta({ description: "The name of the bank." }),
    holder: name.optional().meta({ description: "Who holds it; the company of the books when left out." }),
    branchName: name.optional().meta({ description: "The branch of the bank." }),
})

/** What `misaEditCustomerSchema` reads. */
export interface MisaEditCustomerBody {
    /** A customer or supplier in the books. */
    readonly customerId: string
    /** The name. */
    readonly name: string
    /** A made-up phone number. */
    readonly phone?: string | undefined
}

/** The body of `edit-customer`. */
export const misaEditCustomerSchema: MisaReader<MisaEditCustomerBody> = z.strictObject({
    customerId,
    name: name.meta({ description: "The new name." }),
    phone,
})

/** What `misaAddItemSchema` reads. */
export interface MisaAddItemBody {
    /** The name. */
    readonly name: string
    /** The sale price, VND. */
    readonly price?: number | undefined
}

/** The body of `add-item`. */
export const misaAddItemSchema: MisaReader<MisaAddItemBody> = z.strictObject({
    name: name.meta({ description: "The name of the new item." }),
    price,
})

/** What `misaEditItemSchema` reads. */
export interface MisaEditItemBody {
    /** An item in the books. */
    readonly itemId: string
    /** The name. */
    readonly name: string
    /** The sale price, VND. */
    readonly price?: number | undefined
}

/** The body of `edit-item`. */
export const misaEditItemSchema: MisaReader<MisaEditItemBody> = z.strictObject({
    itemId,
    name: name.meta({ description: "The new name." }),
    price,
})

/** What `misaRemoveCustomerSchema` reads. */
export interface MisaRemoveCustomerBody {
    /** A customer or supplier in the books. */
    readonly customerId: string
}

/** The body of `remove-customer`. */
export const misaRemoveCustomerSchema: MisaReader<MisaRemoveCustomerBody> = z.strictObject({ customerId })

/** What `misaRemoveItemSchema` reads. */
export interface MisaRemoveItemBody {
    /** An item in the books. */
    readonly itemId: string
}

/** The body of `remove-item`. */
export const misaRemoveItemSchema: MisaReader<MisaRemoveItemBody> = z.strictObject({ itemId })

const change = z.number().int().min(-AMOUNT_MAX).max(AMOUNT_MAX)

/** What `misaDebtSchema` reads. */
export interface MisaDebtBody {
    /** A customer or supplier in the books. */
    readonly customerId: string
    /** Added to what is owed, VND. */
    readonly amount: number
    /** Owed to the shop, or by it. */
    readonly side?: "receivable" | "payable" | undefined
}

/** The body of `debt`. */
export const misaDebtSchema: MisaReader<MisaDebtBody> = z.strictObject({
    customerId,
    amount: change.meta({ description: "Added to what is owed, VND; below zero for a payment." }),
    side: z
        .enum(["receivable", "payable"])
        .optional()
        .meta({ description: "Owed to the shop, or by it.", default: "receivable" }),
})

/** What `misaStockSchema` reads. */
export interface MisaStockBody {
    /** An item in the books. */
    readonly itemId: string
    /** How many came in, or went out below zero. */
    readonly quantity: number
}

/** The body of `stock-move`. */
export const misaStockSchema: MisaReader<MisaStockBody> = z.strictObject({
    itemId,
    quantity: change.meta({ description: "How many came in; below zero for how many went out." }),
})

/** What `misaConnectionSchema` reads. */
export interface MisaConnectionBody {
    /** Whether the app is connected. */
    readonly connected: boolean
}

/** The body of `connection`. */
export const misaConnectionSchema: MisaReader<MisaConnectionBody> = z.strictObject({
    connected: z.boolean().meta({ description: "False cuts the app off in AMIS, true connects it again." }),
})

/** What `misaNextSchema` reads. */
export interface MisaNextBody {
    /** What happens to the next request. */
    readonly outcome: "normal" | "fail" | "lose-callback"
}

/** The body of `next-processing`. */
export const misaNextSchema: MisaReader<MisaNextBody> = z.strictObject({
    outcome: z
        .enum(["normal", "fail", "lose-callback"])
        .meta({ description: "What happens to the next request the app sends." }),
})
