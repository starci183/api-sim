import { numberFrom } from "@modules/platform/primitives"
import type {
    HaravanCustomer,
    HaravanLine,
    HaravanOrder,
    HaravanOrderCustomer,
    HaravanProduct,
    HaravanStore,
    HaravanVariant,
} from "./haravan.contracts"
import {
    HARAVAN_IDS,
    HARAVAN_LOCATION_ID,
    HARAVAN_PRODUCTS,
    HARAVAN_SAMPLE_SHOP,
    HARAVAN_SHIPPING_FEE,
} from "./haravan.templates"
import { HARAVAN_MESSAGES } from "./messages/haravan.messages"

/** A person a shop can note as a customer. */
export interface HaravanPerson {
    /** The full name. */
    readonly name: string
    /** At `example.test`. */
    readonly email: string
    /** `84` first. */
    readonly phone: string
}

const words = (key: string): string => HARAVAN_MESSAGES.vi[key] ?? ""

const SPREAD = 1000
const OFFSET_DIGITS = 5
const GRAMS = 300

/** What the record numbers of a shop are moved by: nothing at the sample shop, a made number at any other. */
export const offsetOf = (shopId: string): number =>
    shopId === HARAVAN_SAMPLE_SHOP ? 0 : Number(numberFrom(OFFSET_DIGITS, "haravan", shopId)) * SPREAD

const variantOf = (
    offset: number,
    productId: number,
    index: number,
    position: number,
    [title, sku, price, left]: readonly [string, string, number, number],
): HaravanVariant => ({
    id: offset + HARAVAN_IDS.variant + index,
    product_id: productId,
    title: words(title),
    option1: words(title),
    option2: null,
    option3: null,
    sku,
    barcode: null,
    price,
    compare_at_price: null,
    inventory_quantity: left,
    inventory_management: "haravan",
    inventory_policy: "deny",
    position,
    requires_shipping: true,
    taxable: false,
    grams: GRAMS,
})

/** The products every shop starts with. */
export const productsOf = (shopId: string, now: Date): Array<HaravanProduct> => {
    const offset = offsetOf(shopId)
    const at = now.toISOString()
    let variantCount = 0
    return HARAVAN_PRODUCTS.map((template, index) => {
        const id = offset + HARAVAN_IDS.product + index + 1
        const variants = template.variants.map((variant, position) => {
            variantCount += 1
            return variantOf(offset, id, variantCount, position + 1, variant)
        })
        return {
            id,
            title: words(template.title),
            handle: template.handle,
            body_html: `<p>${words("seed.description")}</p>`,
            vendor: words("seed.productType"),
            product_type: words("seed.productType"),
            tags: null,
            published_scope: "global",
            published_at: at,
            created_at: at,
            updated_at: at,
            options: [
                {
                    id: offset + HARAVAN_IDS.option + index + 1,
                    name: words("seed.option"),
                    position: 1,
                    product_id: id,
                },
            ],
            images: [],
            variants,
        }
    })
}

/** A new customer of this person; the last word of a Vietnamese name is the given name. */
export const customerOf = (id: number, person: HaravanPerson, at: string): HaravanCustomer => {
    const parts = person.name.trim().split(/\s+/)
    return {
        id,
        first_name: parts.at(-1) ?? "",
        last_name: parts.slice(0, -1).join(" "),
        email: person.email,
        phone: person.phone.replace(/^84/, "0"),
        state: "Disabled",
        orders_count: 0,
        total_spent: 0,
        total_paid: 0,
        last_order_id: null,
        last_order_name: null,
        last_order_date: null,
        note: null,
        tags: null,
        accepts_marketing: false,
        verified_email: false,
        birthday: null,
        gender: null,
        created_at: at,
        updated_at: at,
        addresses: [],
        default_address: null,
    }
}

const shownCustomer = (customer: HaravanCustomer): HaravanOrderCustomer => ({
    id: customer.id,
    first_name: customer.first_name,
    last_name: customer.last_name,
    phone: customer.phone,
    email: customer.email,
    orders_count: customer.orders_count,
})

/** What one order is made of. */
export interface HaravanSale {
    /** The number of the order. */
    readonly id: number
    /** The number of its one line. */
    readonly lineId: number
    /** The shop that sells. */
    readonly shopId: string
    /** Where it was placed. */
    readonly source: "web" | "pos"
    /** Who buys, or nobody. */
    readonly customer: HaravanCustomer | null
    /** What is sold. */
    readonly product: HaravanProduct
    /** Which form of it. */
    readonly variant: HaravanVariant
    /** How many. */
    readonly quantity: number
    /** The ISO instant. */
    readonly at: string
}

const lineOf = ({ lineId, product, variant, quantity }: HaravanSale): HaravanLine => ({
    id: lineId,
    product_id: product.id,
    variant_id: variant.id,
    title: product.title,
    variant_title: variant.title,
    name: `${product.title} - ${variant.title}`,
    sku: variant.sku,
    quantity,
    price: variant.price,
    total_discount: 0,
})

/** A new, unpaid order. A web order is sent to the customer and costs shipping; a counter sale is taken along. */
export const orderOf = (sale: HaravanSale): HaravanOrder => {
    const { id, source, customer, variant, quantity, at, shopId } = sale
    const isWeb = source === "web"
    const goods = variant.price * quantity
    const shipping = isWeb ? HARAVAN_SHIPPING_FEE : 0
    const number = `#${HARAVAN_IDS.orderName + id - offsetOf(shopId) - HARAVAN_IDS.order}`
    const gateway = isWeb ? "COD" : "Cash"
    return {
        id,
        number: id,
        name: number,
        order_number: number,
        created_at: at,
        updated_at: at,
        confirmed_at: null,
        closed_at: null,
        cancelled_at: null,
        cancel_reason: null,
        financial_status: "pending",
        fulfillment_status: "notfulfilled",
        confirmed_status: "unconfirmed",
        closed_status: "unclosed",
        cancelled_status: "uncancelled",
        source,
        source_name: source,
        currency: "VND",
        gateway,
        email: customer?.email ?? "",
        contact_email: customer?.email ?? "",
        subtotal_price: goods,
        total_line_items_price: goods,
        total_discounts: 0,
        total_price: goods + shipping,
        total_tax: 0,
        taxes_included: false,
        note: null,
        tags: null,
        location_id: HARAVAN_LOCATION_ID,
        user_id: 0,
        customer: customer ? shownCustomer(customer) : null,
        shipping_address:
            isWeb && customer
                ? {
                      name: `${customer.last_name} ${customer.first_name}`.trim(),
                      address1: words("seed.street"),
                      province: words("seed.province"),
                      province_code: "1001",
                      country_code: "VN",
                      phone: customer.phone,
                  }
                : null,
        line_items: [lineOf(sale)],
        shipping_lines: isWeb ? [{ code: "Standard", title: "Standard", price: shipping }] : [],
        transactions: [],
        fulfillments: [],
        refunds: [],
    }
}

/** Counts the orders of a customer anew: a cancelled order counts for nothing. */
export const recount = (state: HaravanStore, customerId: number): void => {
    const customer = state.customers.find((candidate) => candidate.id === customerId)
    if (!customer) return
    const orders = state.orders.filter((order) => order.customer?.id === customerId && order.cancelled_at === null)
    const last = orders.at(-1)
    customer.orders_count = orders.length
    customer.total_spent = orders.reduce((sum, order) => sum + order.total_price, 0)
    customer.total_paid = orders
        .filter((order) => order.financial_status === "paid")
        .reduce((sum, order) => sum + order.total_price, 0)
    customer.last_order_id = last?.id ?? null
    customer.last_order_name = last?.name ?? null
    customer.last_order_date = last?.created_at ?? null
}
