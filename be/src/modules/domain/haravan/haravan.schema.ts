import { z } from "zod"

const TEXT_MAX = 2000
const ID_MAX = 200
const QUANTITY_MAX = 100
const PRICE_MAX = 1_000_000_000

const id = z.string().max(ID_MAX)
const SCOPE_MAX = 20
const recordId = z.coerce.number().int().positive()

/** A schema that reads a `T`. */
export type HaravanReader<T> = z.ZodType<T>

/** The body of a cancel call; `reason` is marked required by Haravan, whose own example sends none. */
export interface HaravanCancelBody {
    /** Why. */
    readonly reason?: "customer" | "inventory" | "fraud" | "declined" | "other" | undefined
    /** The shop's words. */
    readonly note?: string | undefined
    /** Whether the goods go back to stock. */
    readonly restock?: boolean | undefined
}

/** The body of `orders/{id}/cancel.json`. */
export const haravanCancelSchema: HaravanReader<HaravanCancelBody> = z.object({
    reason: z.enum(["customer", "inventory", "fraud", "declined", "other"]).optional(),
    note: z.string().max(TEXT_MAX).optional(),
    restock: z.boolean().optional(),
})

/** What an order update changes. */
export interface HaravanOrderChanges {
    /** The shop's note. */
    readonly note?: string | null | undefined
    /** Comma separated. */
    readonly tags?: string | null | undefined
}

/** The body of `PUT orders/{id}.json`. */
export interface HaravanUpdateBody {
    /** The members to change. */
    readonly order: HaravanOrderChanges
}

/** The body of an order update. */
export const haravanUpdateSchema: HaravanReader<HaravanUpdateBody> = z.object({
    order: z.object({
        note: z.string().max(TEXT_MAX).nullable().optional(),
        tags: z.string().max(TEXT_MAX).nullable().optional(),
    }),
})

/** The read body of `web-order`. */
export interface HaravanWebOrderBody {
    /** Who buys. */
    readonly profileId: string
    /** What; the first variant of the shop when absent. */
    readonly variantId?: number | undefined
    /** How many. */
    readonly quantity?: number | undefined
}

const variantId = recordId.optional().meta({ description: "A variant of the shop; the first one when absent." })
const quantity = z.number().int().positive().max(QUANTITY_MAX).optional().meta({ description: "How many.", default: 1 })
const orderId = recordId.meta({ description: "The order.", "x-sim-source": "orders" })

/** The body of `web-order`. */
export const haravanWebOrderSchema: HaravanReader<HaravanWebOrderBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who buys.", "x-sim-source": "profiles" }),
    variantId,
    quantity,
})

/** The read body of `pos-sale`. */
export interface HaravanPosSaleBody {
    /** Who buys, nobody in particular when absent. */
    readonly profileId?: string | undefined
    /** What. */
    readonly variantId?: number | undefined
    /** How many. */
    readonly quantity?: number | undefined
}

/** The body of `pos-sale`. */
export const haravanPosSaleSchema: HaravanReader<HaravanPosSaleBody> = z.strictObject({
    profileId: id.optional().meta({
        description: "The customer, when the cashier notes one.",
        "x-sim-source": "profiles",
    }),
    variantId,
    quantity,
})

/** The read body of an action on one order. */
export interface HaravanOrderBody {
    /** Which order. */
    readonly orderId: number
}

/** The body of `payment`, `confirm` and `ship`. */
export const haravanOrderSchema: HaravanReader<HaravanOrderBody> = z.strictObject({ orderId })

/** The read body of `cancel`. */
export interface HaravanCancelOrderBody extends HaravanOrderBody {
    /** Why. */
    readonly reason?: HaravanCancelBody["reason"]
}

/** The body of `cancel`. */
export const haravanCancelOrderSchema: HaravanReader<HaravanCancelOrderBody> = z.strictObject({
    orderId,
    reason: z
        .enum(["customer", "inventory", "fraud", "declined", "other"])
        .optional()
        .meta({ description: "Why the order is cancelled.", default: "other" }),
})

/** The read body of `customer`. */
export interface HaravanCustomerBody {
    /** Who. */
    readonly profileId: string
    /** The shop's note on them. */
    readonly note?: string | undefined
}

/** The body of `customer`. */
export const haravanCustomerSchema: HaravanReader<HaravanCustomerBody> = z.strictObject({
    profileId: id.meta({ description: "The customer to add or change.", "x-sim-source": "profiles" }),
    note: z.string().max(TEXT_MAX).optional().meta({ description: "The shop's note on the customer." }),
})

/** The read body of `product`. */
export interface HaravanProductBody {
    /** Which variant. */
    readonly variantId: number
    /** Its new price. */
    readonly price: number
}

/** The body of `product`. */
export const haravanProductSchema: HaravanReader<HaravanProductBody> = z.strictObject({
    variantId: recordId.meta({ description: "A variant of the shop.", "x-sim-source": "products.variants" }),
    price: z.number().int().nonnegative().max(PRICE_MAX).meta({ description: "The new price in VND." }),
})

/** The read body of `sign-in`. */
export interface HaravanSignInBody {
    /** Which permission page. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
    /** The scopes the person leaves ticked; all that were asked when absent. */
    readonly scopes?: Array<string> | undefined
}

/** The body of `sign-in`. */
export const haravanSignInSchema: HaravanReader<HaravanSignInBody> = z.strictObject({
    requestId: id.meta({ description: "The permission page the app opened.", "x-sim-source": "signInRequests" }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
    scopes: z
        .array(id.meta({ "x-sim-source": "signInRequests.scopes" }))
        .max(SCOPE_MAX)
        .optional()
        .meta({ description: "The scopes left ticked; all that were asked when absent." }),
})

/** The body of an action that takes nothing. */
export const haravanEmptySchema: HaravanReader<Record<string, never>> = z.strictObject({})
