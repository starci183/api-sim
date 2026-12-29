import { z } from "zod"

const TEXT_MAX = 2000
const ADDRESS_MAX = 2000
const ID_MAX = 200
const QUANTITY_MAX = 100
const PRICE_MAX = 1_000_000_000

const id = z.string().max(ID_MAX)
const SCOPE_MAX = 20
const recordId = z.coerce.number().int().positive()

/** A schema that reads a `T`. */
export type SapoReader<T> = z.ZodType<T>

/** The body of a cancel call; every member is optional. */
export interface SapoCancelBody {
    /** Why. */
    readonly reason?: "customer" | "inventory" | "fraud" | "other" | undefined
    /** Whether the goods go back to stock. */
    readonly restock?: boolean | undefined
}

/** The body of `orders/{id}/cancel.json`. */
export const sapoCancelSchema: SapoReader<SapoCancelBody> = z.object({
    reason: z.enum(["customer", "inventory", "fraud", "other"]).optional(),
    restock: z.boolean().optional(),
})

/** The members of a webhook a call sends. */
export interface SapoWebhookFields {
    /** Which event. */
    readonly topic?: string | undefined
    /** Where to. */
    readonly address?: string | undefined
    /** `json` or `xml`. */
    readonly format?: string | undefined
}

/** What a webhook call sends. */
export interface SapoWebhookBody {
    /** The webhook. */
    readonly webhook: SapoWebhookFields
}

/** The body of `POST` and `PUT` of a webhook. */
export const sapoWebhookSchema: SapoReader<SapoWebhookBody> = z.object({
    webhook: z.object({
        topic: id.optional(),
        address: z.string().max(ADDRESS_MAX).optional(),
        format: id.optional(),
    }),
})

/** The members of a customer a call sends. */
export interface SapoCustomerFields {
    /** The given name. */
    readonly first_name?: string | undefined
    /** The other names. */
    readonly last_name?: string | undefined
    /** The e-mail. */
    readonly email?: string | undefined
    /** The number. */
    readonly phone?: string | undefined
    /** The shop's note. */
    readonly note?: string | undefined
    /** Comma separated. */
    readonly tags?: string | undefined
}

/** What a customer call sends. */
export interface SapoCustomerInput {
    /** The customer. */
    readonly customer: SapoCustomerFields
}

const word = z.string().max(TEXT_MAX).optional()

/** The body of `POST` and `PUT` of a customer. */
export const sapoCustomerInputSchema: SapoReader<SapoCustomerInput> = z.object({
    customer: z.object({ first_name: word, last_name: word, email: word, phone: word, note: word, tags: word }),
})

const variantId = recordId.optional().meta({ description: "A variant of the shop; the first one when absent." })
const quantity = z.number().int().positive().max(QUANTITY_MAX).optional().meta({ description: "How many.", default: 1 })
const orderId = recordId.meta({ description: "The order.", "x-sim-source": "orders" })

/** The read body of `web-order`. */
export interface SapoWebOrderBody {
    /** Who buys. */
    readonly profileId: string
    /** What. */
    readonly variantId?: number | undefined
    /** How many. */
    readonly quantity?: number | undefined
}

/** The body of `web-order`. */
export const sapoWebOrderSchema: SapoReader<SapoWebOrderBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who buys.", "x-sim-source": "profiles" }),
    variantId,
    quantity,
})

/** The read body of `pos-sale`. */
export interface SapoPosSaleBody {
    /** Who buys, nobody in particular when absent. */
    readonly profileId?: string | undefined
    /** What. */
    readonly variantId?: number | undefined
    /** How many. */
    readonly quantity?: number | undefined
}

/** The body of `pos-sale`. */
export const sapoPosSaleSchema: SapoReader<SapoPosSaleBody> = z.strictObject({
    profileId: id.optional().meta({
        description: "The customer, when the cashier notes one.",
        "x-sim-source": "profiles",
    }),
    variantId,
    quantity,
})

/** The read body of an action on one order. */
export interface SapoOrderBody {
    /** Which order. */
    readonly orderId: number
}

/** The body of `payment` and `ship`. */
export const sapoOrderSchema: SapoReader<SapoOrderBody> = z.strictObject({ orderId })

/** The read body of `cancel`. */
export interface SapoCancelOrderBody extends SapoOrderBody {
    /** Why. */
    readonly reason?: SapoCancelBody["reason"]
}

/** The body of `cancel`. */
export const sapoCancelOrderSchema: SapoReader<SapoCancelOrderBody> = z.strictObject({
    orderId,
    reason: z
        .enum(["customer", "inventory", "fraud", "other"])
        .optional()
        .meta({ description: "Why the order is cancelled.", default: "other" }),
})

/** The read body of `customer`. */
export interface SapoCustomerBody {
    /** Who. */
    readonly profileId: string
    /** The shop's note. */
    readonly note?: string | undefined
}

/** The body of `customer`. */
export const sapoCustomerSchema: SapoReader<SapoCustomerBody> = z.strictObject({
    profileId: id.meta({ description: "The customer to add or change.", "x-sim-source": "profiles" }),
    note: z.string().max(TEXT_MAX).optional().meta({ description: "The shop's note on the customer." }),
})

/** The read body of `product`. */
export interface SapoProductBody {
    /** Which variant. */
    readonly variantId: number
    /** Its new price. */
    readonly price: number
}

/** The body of `product`. */
export const sapoProductSchema: SapoReader<SapoProductBody> = z.strictObject({
    variantId: recordId.meta({ description: "A variant of the shop.", "x-sim-source": "products.variants" }),
    price: z.number().int().nonnegative().max(PRICE_MAX).meta({ description: "The new price in VND." }),
})

/** The read body of `sign-in`. */
export interface SapoSignInBody {
    /** Which permission page. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
    /** The scopes the person leaves ticked; all that were asked when absent. */
    readonly scopes?: Array<string> | undefined
}

const tickedScope = id.meta({ "x-sim-source": "signInRequests.scopes" })
const tickedScopes = z.array(tickedScope).max(SCOPE_MAX).optional().meta({ description: "The scopes left ticked." })

/** The body of `sign-in`. */
export const sapoSignInSchema: SapoReader<SapoSignInBody> = z.strictObject({
    requestId: id.meta({ description: "The permission page the app opened.", "x-sim-source": "signInRequests" }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
    scopes: tickedScopes,
})

/** The body of an action that takes nothing. */
export const sapoEmptySchema: SapoReader<Record<string, never>> = z.strictObject({})
