/** The webhooks: one body per type, keys in PascalCase, sent to the address the app registered for that type. */
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type {
    KiotVietCustomer,
    KiotVietInvoice,
    KiotVietOrder,
    KiotVietProduct,
    KiotVietStore,
} from "./kiotviet.contracts"
import type { KiotVietRow } from "./kiotviet-page.policy"
import { customerView, invoiceView, lineViews, orderView, productView } from "./kiotviet-view.mapper"

type Context = SimulationContext<KiotVietStore>

/** What a queued webhook holds: the body, and the secret it is signed with. */
export interface KiotVietPayload {
    /** What is sent. */
    readonly body: unknown
    /** The Base64 secret of the registration, or null. */
    readonly secret: string | null
}

const UUID_PARTS = [8, 4, 4, 4, 12]

const uuidOf = (context: Context): string => UUID_PARTS.map((length) => context.randomHex(length)).join("-")

const pascal = (key: string): string => `${key.charAt(0).toUpperCase()}${key.slice(1)}`

/** The API's row with the webhook's key names; only the keys named are taken. */
const pick = (row: KiotVietRow, keys: ReadonlyArray<string>): KiotVietRow =>
    Object.fromEntries(keys.map((key) => [pascal(key), row[key] ?? null]))

const picked = (rows: unknown, keys: ReadonlyArray<string>): Array<KiotVietRow> =>
    Array.isArray(rows) ? rows.map((row: KiotVietRow) => pick(row, keys)) : []

/** Sends one body to the address registered for this type, when there is one and it is active. */
const send = (context: Context, type: string, bodyOf: () => unknown): Array<SimulationDeliveryId> =>
    context.state.webhooks
        .filter((hook) => hook.type === type && hook.isActive)
        .map((hook) => {
            const payload: KiotVietPayload = { body: bodyOf(), secret: hook.secret }
            return context.emit({ type, url: hook.url, payload })
        })

const notify = (context: Context, type: string, data: ReadonlyArray<KiotVietRow>): Array<SimulationDeliveryId> =>
    send(context, type, () => ({
        Id: uuidOf(context),
        // the body is made once: a retry sends the same bytes, so this stays 1
        Attempt: 1,
        Notifications: [{ Action: `${type}.${context.state.retailerId}`, Data: data }],
    }))

const DOCUMENT_KEYS = [
    "id",
    "code",
    "purchaseDate",
    "branchId",
    "soldById",
    "soldByName",
    "customerId",
    "customerCode",
    "customerName",
    "total",
    "totalPayment",
    "discount",
    "status",
    "statusValue",
    "description",
    "usingCod",
    "modifiedDate",
]
const LINE_KEYS = ["productId", "productCode", "productName", "quantity", "price", "discount", "discountRatio"]
const PAYMENT_KEYS = [
    "id",
    "code",
    "amount",
    "accountId",
    "bankAccount",
    "method",
    "status",
    "statusValue",
    "transDate",
]

/** `invoice.update`. */
export const invoiceEvent = (context: Context, invoice: KiotVietInvoice): Array<SimulationDeliveryId> => {
    const row = invoiceView(context.state, invoice, true)
    return notify(context, "invoice.update", [
        {
            ...pick(row, [...DOCUMENT_KEYS, "branchName"]),
            DiscountRatio: 0,
            InvoiceDelivery: null,
            InvoiceDetails: picked(row.invoiceDetails, LINE_KEYS),
            Payments: picked(row.payments, PAYMENT_KEYS),
        },
    ])
}

/** `order.update`. */
export const orderEvent = (context: Context, order: KiotVietOrder): Array<SimulationDeliveryId> =>
    notify(context, "order.update", [
        {
            ...pick(orderView(context.state, order), DOCUMENT_KEYS),
            DiscountRatio: 0,
            OrderDetails: picked(lineViews(context.state, order.lines), LINE_KEYS),
        },
    ])

/** `customer.update`. */
export const customerEvent = (context: Context, customer: KiotVietCustomer): Array<SimulationDeliveryId> =>
    notify(context, "customer.update", [
        pick(customerView(context.state, customer, false), [
            "id",
            "code",
            "name",
            "gender",
            "birthDate",
            "contactNumber",
            "address",
            "locationName",
            "email",
            "modifiedDate",
            "type",
            "organization",
            "taxCode",
            "comments",
        ]),
    ])

/** `customer.delete`, which the page shows without an envelope. */
export const customerGoneEvent = (context: Context, customerId: string): Array<SimulationDeliveryId> =>
    send(context, "customer.delete", () => ({ RemoveId: [Number(customerId)] }))

/** `product.update`. */
export const productEvent = (context: Context, product: KiotVietProduct): Array<SimulationDeliveryId> => {
    const row = productView(context.state, product)
    return notify(context, "product.update", [
        {
            ...pick(row, [
                "id",
                "code",
                "name",
                "fullName",
                "categoryId",
                "categoryName",
                "allowsSale",
                "hasVariants",
                "basePrice",
                "weight",
                "unit",
                "conversionValue",
                "modifiedDate",
            ]),
            Attributes: [],
            Units: [],
            Inventories: picked(row.inventories, ["productId", "branchId", "branchName", "onHand", "cost", "reserved"]),
            PriceBooks: [],
            Images: [],
        },
    ])
}

/** `stock.update`: the products at one branch. */
export const stockEvent = (
    context: Context,
    branchId: string,
    productIds: ReadonlyArray<string>,
): Array<SimulationDeliveryId> => {
    const data = context.state.products
        .filter((product) => productIds.includes(product.id))
        .flatMap((product) => {
            const rows = productView(context.state, product).inventories
            const here = picked(rows, [
                "productId",
                "productCode",
                "productName",
                "branchId",
                "branchName",
                "cost",
                "onHand",
                "reserved",
            ])
            return here.filter((row) => row.BranchId === Number(branchId))
        })
    return notify(context, "stock.update", data)
}

/** The ids of the webhooks that were queued. */
export const sent = (...ids: ReadonlyArray<ReadonlyArray<SimulationDeliveryId>>): Array<string> =>
    ids.flat().filter((id): id is string => id !== null)
