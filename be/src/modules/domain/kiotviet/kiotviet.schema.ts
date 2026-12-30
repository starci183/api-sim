/** The shapes of what comes in: the bodies of the API's writes and of the actions of the screen. */
import { z } from "zod"
import type { KiotVietMethod } from "./kiotviet.contracts"

/** A schema that reads a `T`. */
export type KiotVietReader<T> = z.ZodType<T>

const TEXT_MAX = 2000
const NAME_MAX = 200
const LINES_MAX = 100
const QUANTITY_MAX = 100_000
const MONEY_MAX = 1_000_000_000_000
const TAX_MAX = 50

const text = z.string().max(TEXT_MAX)
const name = z.string().trim().min(1).max(NAME_MAX)
/** An id as the app or the screen sends it, a number or its text. */
const ref = z.coerce
    .string()
    .max(16)
    .regex(/^[1-9]\d{0,15}$/)
const money = z.number().min(0).max(MONEY_MAX)
const quantity = z.coerce.number().int().positive().max(QUANTITY_MAX)
const moment = z
    .string()
    .max(NAME_MAX)
    .refine((value) => !Number.isNaN(Date.parse(value)), "not a time")
const method = z.enum(["Cash", "Card", "Transfer"])

const customerFields = z.looseObject({
    gender: z.boolean().nullish(),
    birthDate: moment.nullish(),
    contactNumber: z.string().max(NAME_MAX).nullish(),
    address: text.nullish(),
    locationName: z.string().max(NAME_MAX).nullish(),
    wardName: z.string().max(NAME_MAX).nullish(),
    email: z.string().max(NAME_MAX).nullish(),
    comments: text.nullish(),
    type: z.union([z.literal(0), z.literal(1)]).nullish(),
    organization: z.string().max(NAME_MAX).nullish(),
    taxCode: z.string().max(TAX_MAX).nullish(),
    groupIds: z.array(ref).max(LINES_MAX).nullish(),
})

/** The fields of a customer as a write sends them. */
export interface KiotVietCustomerFieldsBody {
    /** True for a man. */
    readonly gender?: boolean | null | undefined
    /** The day of birth. */
    readonly birthDate?: string | null | undefined
    /** The phone number. */
    readonly contactNumber?: string | null | undefined
    /** The address. */
    readonly address?: string | null | undefined
    /** The province and district. */
    readonly locationName?: string | null | undefined
    /** The ward. */
    readonly wardName?: string | null | undefined
    /** The e-mail address. */
    readonly email?: string | null | undefined
    /** A note. */
    readonly comments?: string | null | undefined
    /** 0 a person, 1 an organisation. */
    readonly type?: 0 | 1 | null | undefined
    /** The organisation. */
    readonly organization?: string | null | undefined
    /** The tax code. */
    readonly taxCode?: string | null | undefined
    /** The groups. */
    readonly groupIds?: Array<string> | null | undefined
}

/** A new customer. */
export interface KiotVietCustomerCreate extends KiotVietCustomerFieldsBody {
    /** Its name. */
    readonly name: string
    /** Its code, made when left out. */
    readonly code?: string | null | undefined
}

/** The body of `POST /customers`. */
export const customerCreateSchema: KiotVietReader<KiotVietCustomerCreate> = customerFields.extend({
    name,
    code: z.string().max(NAME_MAX).nullish(),
})

/** A change of a customer: what is left out stays. */
export interface KiotVietCustomerChange extends KiotVietCustomerFieldsBody {
    /** The new name. */
    readonly name?: string | null | undefined
}

/** The body of `PUT /customers/{id}`: what is left out stays. */
export const customerChangeSchema: KiotVietReader<KiotVietCustomerChange> = customerFields.extend({
    name: name.nullish(),
})

const line = z.looseObject({
    productId: ref.nullish(),
    productCode: z.string().max(NAME_MAX).nullish(),
    quantity,
    price: money.nullish(),
    discount: money.nullish(),
    note: text.nullish(),
})

const lines = z.array(line).min(1).max(LINES_MAX)

/** One line as a write sends it. */
export interface KiotVietLineBody {
    /** The product. */
    readonly productId?: string | null | undefined
    /** Its code instead. */
    readonly productCode?: string | null | undefined
    /** How many. */
    readonly quantity: number
    /** The price of one. */
    readonly price?: number | null | undefined
    /** What is taken off. */
    readonly discount?: number | null | undefined
    /** A note. */
    readonly note?: string | null | undefined
}

/** A new invoice. */
export interface KiotVietInvoiceCreate {
    /** The branch. */
    readonly branchId: string
    /** When it was bought. */
    readonly purchaseDate?: string | null | undefined
    /** The customer. */
    readonly customerId?: string | null | undefined
    /** What is taken off. */
    readonly discount?: number | null | undefined
    /** What is paid now. */
    readonly totalPayment?: number | null | undefined
    /** How it is paid. */
    readonly method?: KiotVietMethod | null | undefined
    /** The bank account. */
    readonly accountId?: string | null | undefined
    /** Who sold. */
    readonly soldById?: string | null | undefined
    /** The order it comes from. */
    readonly orderId?: string | null | undefined
    /** The lines. */
    readonly invoiceDetails: Array<KiotVietLineBody>
}

/** The body of `POST /invoices`. */
export const invoiceCreateSchema: KiotVietReader<KiotVietInvoiceCreate> = z.looseObject({
    branchId: ref,
    purchaseDate: moment.nullish(),
    customerId: ref.nullish(),
    discount: money.nullish(),
    totalPayment: money.nullish(),
    method: method.nullish(),
    accountId: ref.nullish(),
    soldById: ref.nullish(),
    orderId: ref.nullish(),
    invoiceDetails: lines,
})

/** A change of an invoice. */
export interface KiotVietInvoiceChange {
    /** The new status. */
    readonly status?: 1 | 2 | 3 | 5 | null | undefined
    /** Who sold. */
    readonly soldById?: string | null | undefined
    /** A note. */
    readonly description?: string | null | undefined
}

/** The body of `PUT /invoices/{id}`. */
export const invoiceChangeSchema: KiotVietReader<KiotVietInvoiceChange> = z.looseObject({
    status: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5)]).nullish(),
    soldById: ref.nullish(),
    description: text.nullish(),
})

/** Which invoice to cancel. */
export interface KiotVietInvoiceCancel {
    /** The invoice. */
    readonly id: string
    /** Whether its receipts go too. */
    readonly isVoidPayment?: boolean | null | undefined
}

/** The body of `DELETE /invoices`. */
export const invoiceCancelSchema: KiotVietReader<KiotVietInvoiceCancel> = z.looseObject({
    id: ref,
    isVoidPayment: z.boolean().nullish(),
})

/** A receipt on an invoice. */
export interface KiotVietPaymentBody {
    /** The money. */
    readonly amount: number
    /** How it is paid. */
    readonly method: KiotVietMethod
    /** The bank account. */
    readonly accountId?: string | null | undefined
    /** The invoice. */
    readonly invoiceId: string
}

/** The body of `POST /payments`. */
export const paymentSchema: KiotVietReader<KiotVietPaymentBody> = z.looseObject({
    amount: z.number().positive().max(MONEY_MAX),
    method,
    accountId: ref.nullish(),
    invoiceId: ref,
})

const orderCustomer = z.looseObject({
    id: ref.nullish(),
    name: name.nullish(),
    contactNumber: z.string().max(NAME_MAX).nullish(),
    address: text.nullish(),
})

/** The customer an order names. */
export interface KiotVietBuyerBody {
    /** A customer the store has. */
    readonly id?: string | null | undefined
    /** The name of a new one. */
    readonly name?: string | null | undefined
    /** The phone number. */
    readonly contactNumber?: string | null | undefined
    /** The address. */
    readonly address?: string | null | undefined
}

/** A new order. */
export interface KiotVietOrderCreate {
    /** The branch. */
    readonly branchId: string
    /** When it was ordered. */
    readonly purchaseDate?: string | null | undefined
    /** Who took it. */
    readonly soldById?: string | null | undefined
    /** What is taken off. */
    readonly discount?: number | null | undefined
    /** A note. */
    readonly description?: string | null | undefined
    /** How it is paid. */
    readonly method?: KiotVietMethod | null | undefined
    /** What is paid ahead. */
    readonly totalPayment?: number | null | undefined
    /** The bank account. */
    readonly accountId?: string | null | undefined
    /** Whether it is completed at once. */
    readonly makeInvoice?: boolean | null | undefined
    /** The lines. */
    readonly orderDetails: Array<KiotVietLineBody>
    /** The customer. */
    readonly customer?: KiotVietBuyerBody | null | undefined
}

/** The body of `POST /orders`. */
export const orderCreateSchema: KiotVietReader<KiotVietOrderCreate> = z.looseObject({
    branchId: ref,
    purchaseDate: moment.nullish(),
    soldById: ref.nullish(),
    discount: money.nullish(),
    description: text.nullish(),
    method: method.nullish(),
    totalPayment: money.nullish(),
    accountId: ref.nullish(),
    makeInvoice: z.boolean().nullish(),
    orderDetails: lines,
    customer: orderCustomer.nullish(),
})

/** A change of an order. */
export interface KiotVietOrderChange {
    /** Who took it. */
    readonly soldById?: string | null | undefined
    /** A note. */
    readonly description?: string | null | undefined
    /** The new lines. */
    readonly orderDetails?: Array<KiotVietLineBody> | null | undefined
}

/** The body of `PUT /orders/{id}`. */
export const orderChangeSchema: KiotVietReader<KiotVietOrderChange> = z.looseObject({
    soldById: ref.nullish(),
    description: text.nullish(),
    orderDetails: lines.nullish(),
})

/** The registration as the app writes it. */
export interface KiotVietWebhookFields {
    /** The event. */
    readonly Type: string
    /** Where it goes. */
    readonly Url: string
    /** False to register it switched off. */
    readonly IsActive?: boolean | null | undefined
    /** A note. */
    readonly Description?: string | null | undefined
    /** The Base64 secret that signs. */
    readonly Secret?: string | null | undefined
}

/** The body of a registration. */
export interface KiotVietWebhookBody {
    /** The registration. */
    readonly Webhook: KiotVietWebhookFields
}

/** The body of `POST /webhooks`. */
export const webhookSchema: KiotVietReader<KiotVietWebhookBody> = z.looseObject({
    Webhook: z.looseObject({
        Type: z.string().max(NAME_MAX),
        Url: z.url({ protocol: /^https?$/ }).max(TEXT_MAX),
        IsActive: z.boolean().nullish(),
        Description: text.nullish(),
        Secret: z.string().max(NAME_MAX).nullish(),
    }),
})

const branchChoice = ref.meta({ description: "The branch.", "x-sim-source": "branches" })
const productChoice = ref.meta({ description: "The product.", "x-sim-source": "products" })
const customerChoice = ref.meta({ description: "The customer.", "x-sim-source": "customers" })
const invoiceChoice = ref.meta({ description: "The invoice.", "x-sim-source": "invoices" })
const orderChoice = ref.meta({ description: "The order.", "x-sim-source": "orders" })
const count = quantity.meta({ description: "How many." })

/** What the cashier sells. */
export interface KiotVietSell {
    /** The branch. */
    readonly branchId: string
    /** The product. */
    readonly productId: string
    /** How many. */
    readonly quantity: number
    /** The customer. */
    readonly customerId?: string | undefined
    /** How the customer pays. */
    readonly method?: KiotVietMethod | undefined
}

/** The body of `sell`. */
export const sellSchema: KiotVietReader<KiotVietSell> = z.strictObject({
    branchId: branchChoice,
    productId: productChoice,
    quantity: count,
    customerId: customerChoice.optional(),
    method: method.optional().meta({ description: "How the customer pays.", default: "Cash" }),
})

/** What a customer orders. */
export interface KiotVietTakeOrder {
    /** The branch. */
    readonly branchId: string
    /** The product. */
    readonly productId: string
    /** How many. */
    readonly quantity: number
    /** The customer. */
    readonly customerId?: string | undefined
}

/** The body of `take-order`. */
export const takeOrderSchema: KiotVietReader<KiotVietTakeOrder> = z.strictObject({
    branchId: branchChoice,
    productId: productChoice,
    quantity: count,
    customerId: customerChoice.optional(),
})

/** The invoice to cancel. */
export interface KiotVietCancelInvoice {
    /** The invoice. */
    readonly invoiceId: string
}

/** The body of `cancel-invoice`. */
export const cancelInvoiceSchema: KiotVietReader<KiotVietCancelInvoice> = z.strictObject({ invoiceId: invoiceChoice })

/** The order to hand over. */
export interface KiotVietCompleteOrder {
    /** The order. */
    readonly orderId: string
}

/** The body of `complete-order`. */
export const completeOrderSchema: KiotVietReader<KiotVietCompleteOrder> = z.strictObject({ orderId: orderChoice })

const person = z.strictObject({
    contactNumber: z.string().max(NAME_MAX).optional().meta({ description: "An invented phone number." }),
    address: text.optional().meta({ description: "The address." }),
    comments: text.optional().meta({ description: "A note of the staff." }),
})

/** What the staff writes of a customer. */
export interface KiotVietPersonBody {
    /** The phone number. */
    readonly contactNumber?: string | undefined
    /** The address. */
    readonly address?: string | undefined
    /** A note. */
    readonly comments?: string | undefined
}

/** A new customer at the counter. */
export interface KiotVietAddCustomer extends KiotVietPersonBody {
    /** The name. */
    readonly name: string
}

/** The body of `add-customer`. */
export const addCustomerSchema: KiotVietReader<KiotVietAddCustomer> = person.extend({
    name: name.meta({ description: "The customer's name." }),
})

/** A change of a customer at the counter. */
export interface KiotVietEditCustomer extends KiotVietPersonBody {
    /** The customer. */
    readonly customerId: string
    /** The new name. */
    readonly name?: string | undefined
}

/** The body of `edit-customer`: what is left empty stays. */
export const editCustomerSchema: KiotVietReader<KiotVietEditCustomer> = person.extend({
    customerId: customerChoice,
    name: name.optional().meta({ description: "The new name." }),
})

/** The customer to delete. */
export interface KiotVietDeleteCustomer {
    /** The customer. */
    readonly customerId: string
}

/** The body of `delete-customer`. */
export const deleteCustomerSchema: KiotVietReader<KiotVietDeleteCustomer> = z.strictObject({
    customerId: customerChoice,
})

/** A new price. */
export interface KiotVietChangePrice {
    /** The product. */
    readonly productId: string
    /** The price in VND. */
    readonly basePrice: number
}

/** The body of `change-price`. */
export const changePriceSchema: KiotVietReader<KiotVietChangePrice> = z.strictObject({
    productId: productChoice,
    basePrice: z.coerce.number().int().min(0).max(MONEY_MAX).meta({ description: "The new price in VND." }),
})

/** Goods that arrive. */
export interface KiotVietReceiveStock {
    /** The branch. */
    readonly branchId: string
    /** The product. */
    readonly productId: string
    /** How many. */
    readonly quantity: number
}

/** The body of `receive-stock`. */
export const receiveStockSchema: KiotVietReader<KiotVietReceiveStock> = z.strictObject({
    branchId: branchChoice,
    productId: productChoice,
    quantity: count,
})
