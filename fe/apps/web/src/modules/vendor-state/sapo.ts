import { z } from "zod"
import type { SapoStateData } from "@/modules/types"

const LINE = z.object({
    title: z.string(),
    variant_title: z.string(),
    sku: z.string(),
    quantity: z.number(),
    price: z.string(),
})

const PERSON = z.object({ id: z.number(), first_name: z.string(), last_name: z.string(), email: z.string() })

const ORDER = z.object({
    id: z.number(),
    name: z.string(),
    created_on: z.string(),
    cancelled_on: z.string().nullable(),
    confirmed: z.boolean(),
    financial_status: z.string(),
    fulfillment_status: z.string().nullable(),
    source_name: z.string(),
    total_price: z.string(),
    note: z.string().nullable(),
    customer: PERSON.nullable(),
    line_items: z.array(LINE),
    shipping_lines: z.array(z.object({ price: z.coerce.number() })),
})

const CUSTOMER = PERSON.extend({
    phone: z.string(),
    orders_count: z.number(),
    total_spent: z.string(),
    note: z.string().nullable(),
})

const PRODUCT = z.object({
    id: z.number(),
    name: z.string(),
    variants: z.array(
        z.object({
            id: z.number(),
            title: z.string(),
            sku: z.string(),
            price: z.string(),
            inventory_quantity: z.number(),
        }),
    ),
})

const STATE = z.object({
    name: z.string(),
    logo: z.string().nullable(),
    domain: z.string(),
    customers: z.array(CUSTOMER),
    products: z.array(PRODUCT),
    orders: z.array(ORDER),
})

/** The store in the vendor's data; nothing for data that is not it. */
export const sapoStateOf = (data: unknown): SapoStateData | undefined => STATE.safeParse(data).data
