import { z } from "zod"
import type { KiotVietStore } from "@/modules/types"

const NAMED = z.object({ id: z.string(), name: z.string() })

const LINE = z.object({ productId: z.string(), quantity: z.number(), price: z.number(), discount: z.number() })

const DOCUMENT = z.object({
    id: z.string(),
    code: z.string(),
    purchaseDate: z.string(),
    branchId: z.string(),
    soldById: z.string(),
    customerId: z.string().nullable(),
    lines: z.array(LINE),
    discount: z.number(),
    status: z.number(),
    description: z.string(),
})

const INVOICE = DOCUMENT.extend({
    payments: z.array(z.object({ amount: z.number(), method: z.enum(["Cash", "Card", "Transfer"]) })),
})

const ORDER = DOCUMENT.extend({ totalPayment: z.number() })

const CUSTOMER = NAMED.extend({
    code: z.string(),
    contactNumber: z.string(),
    address: z.string(),
    email: z.string(),
    comments: z.string(),
    groupIds: z.array(z.string()),
})

const PRODUCT = NAMED.extend({
    code: z.string(),
    barCode: z.string(),
    unit: z.string(),
    categoryId: z.string(),
    basePrice: z.number(),
    stock: z.array(z.object({ branchId: z.string(), onHand: z.number() })),
})

const FRONT = z.object({ name: z.string(), logo: z.string().nullable(), retailer: z.string(), branch: z.string() })

const STATE = z.object({
    front: FRONT,
    retailerId: z.number(),
    branches: z.array(NAMED),
    users: z.array(NAMED),
    categories: z.array(NAMED),
    groups: z.array(NAMED),
    customers: z.array(CUSTOMER),
    products: z.array(PRODUCT),
    invoices: z.array(INVOICE),
    orders: z.array(ORDER),
})

/** The store in the vendor's data; nothing for data that is not it. */
export const kiotvietStoreOf = (data: unknown): KiotVietStore | undefined => STATE.safeParse(data).data
