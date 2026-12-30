import { numberFrom } from "@modules/platform/primitives"
import type {
    SapoCustomer,
    SapoLine,
    SapoOrder,
    SapoProduct,
    SapoStore,
    SapoTransaction,
    SapoVariant,
} from "./sapo.contracts"
import { amountOf, moneyOf } from "./sapo-format.policy"
import { SAPO_IDS, SAPO_PRODUCTS, SAPO_SAMPLE_SHOP, SAPO_SHIPPING_FEE } from "./sapo.templates"
import { SAPO_MESSAGES } from "./messages/sapo.messages"

const words = (key: string): string => SAPO_MESSAGES.vi[key] ?? ""

const SPREAD = 1000
const OFFSET_DIGITS = 5
const GRAMS = 300
const NUMBER_OFFSET = 1000

/** What the record numbers of a shop are moved by: nothing at the sample shop, a made number at any other. */
export const offsetOf = (shopId: string): number =>
    shopId === SAPO_SAMPLE_SHOP ? 0 : Number(numberFrom(OFFSET_DIGITS, "sapo", shopId)) * SPREAD

const variantOf = (
    id: number,
    productId: number,
    position: number,
    [title, sku, price, left]: readonly [string, string, number, number],
    at: string,
): SapoVariant => ({
    id,
    product_id: productId,
    title: words(title),
    option1: words(title),
    option2: null,
    option3: null,
    price: moneyOf(price),
    compare_at_price: null,
    sku,
    barcode: null,
    position,
    grams: GRAMS,
    weight: GRAMS / 1000,
    weight_unit: "kg",
    inventory_quantity: left,
    inventory_management: "bizweb",
    inventory_policy: "deny",
    requires_shipping: true,
    image_id: null,
    created_on: at,
    modified_on: at,
})

/** The products every shop starts with. */
export const productsOf = (shopId: string, at: string): Array<SapoProduct> => {
    const offset = offsetOf(shopId)
    let variantCount = 0
    return SAPO_PRODUCTS.map((template, index) => {
        const id = offset + SAPO_IDS.product + index + 1
        const variants = template.variants.map((variant, position) => {
            variantCount += 1
            return variantOf(offset + SAPO_IDS.variant + variantCount, id, position + 1, variant, at)
        })
        return {
            id,
            name: words(template.name),
            alias: template.alias,
            content: `<p>${words("seed.description")}</p>`,
            summary: words("seed.description"),
            vendor: words("seed.productType"),
            product_type: words("seed.productType"),
            tags: "",
            created_on: at,
            modified_on: at,
            published_on: at,
            variants,
            options: [
                {
                    id: offset + SAPO_IDS.option + index + 1,
                    product_id: id,
                    name: words("seed.option"),
                    position: 1,
                    values: variants.map((variant) => variant.title),
                },
            ],
            images: [],
            image: null,
        }
    })
}

/** What a new customer is made of. */
export interface SapoPersonFields {
    /** The given name. */
    readonly first_name: string
    /** The other names. */
    readonly last_name: string
    /** The e-mail. */
    readonly email: string
    /** The number. */
    readonly phone: string
}

/** The names of a full name: the last word of a Vietnamese one is the given name. */
export const namesOf = (name: string): Pick<SapoPersonFields, "first_name" | "last_name"> => {
    const parts = name.trim().split(/\s+/)
    return { first_name: parts.at(-1) ?? "", last_name: parts.slice(0, -1).join(" ") }
}

/** A new customer. */
export const customerOf = (id: number, fields: SapoPersonFields, at: string): SapoCustomer => ({
    id,
    ...fields,
    state: "disabled",
    orders_count: 0,
    total_spent: moneyOf(0),
    last_order_id: null,
    last_order_name: null,
    note: null,
    tags: "",
    gender: null,
    dob: null,
    accepts_marketing: false,
    verified_email: false,
    created_on: at,
    modified_on: at,
    addresses: [],
    default_address: null,
})

/** What one order is made of. */
export interface SapoSale {
    /** The number of the order. */
    readonly id: number
    /** The number of its one line. */
    readonly lineId: number
    /** Its running number in the shop. */
    readonly number: number
    /** Where it was placed. */
    readonly source: "web" | "pos"
    /** Who buys, or nobody. */
    readonly customer: SapoCustomer | null
    /** What is sold. */
    readonly product: SapoProduct
    /** Which form of it. */
    readonly variant: SapoVariant
    /** How many. */
    readonly quantity: number
    /** The instant. */
    readonly at: string
}

/** The one line of an order: the product's name and the variant's own facts. */
const lineOf = ({ lineId, product, variant, quantity }: SapoSale): SapoLine => {
    const { id: variant_id, title: variant_title, sku, price, grams } = variant
    const names = { title: product.name, variant_title, name: `${product.name} - ${variant_title}` }
    const goods = { product_id: product.id, variant_id, sku, price, grams, quantity }
    return { id: lineId, ...goods, ...names, total_discount: moneyOf(0), fulfillment_status: null }
}

/** A new, unpaid order. A web order is sent to the customer and costs shipping; a counter sale is taken along. */
export const orderOf = (sale: SapoSale): SapoOrder => {
    const { id, number, source, customer, variant, quantity, at } = sale
    const isWeb = source === "web"
    const goods = amountOf(variant.price) * quantity
    const shipping = isWeb ? SAPO_SHIPPING_FEE : 0
    const gateway = isWeb ? "COD" : "Cash"
    return {
        id,
        number,
        order_number: number + NUMBER_OFFSET,
        name: `#${number + NUMBER_OFFSET}`,
        token: `simtok${id}`,
        created_on: at,
        modified_on: at,
        processed_on: at,
        closed_on: null,
        cancelled_on: null,
        cancel_reason: null,
        status: "open",
        financial_status: "pending",
        fulfillment_status: null,
        confirmed: false,
        source_name: source,
        location_id: null,
        user_id: null,
        currency: "VND",
        gateway,
        payment_gateway_names: [gateway],
        email: customer?.email ?? "",
        note: null,
        tags: "",
        test: false,
        total_line_items_price: moneyOf(goods),
        total_discounts: moneyOf(0),
        subtotal_price: moneyOf(goods),
        total_tax: moneyOf(0),
        total_price: moneyOf(goods + shipping),
        taxes_included: false,
        total_weight: variant.grams * quantity,
        customer: customer
            ? { id: customer.id, first_name: customer.first_name, last_name: customer.last_name, email: customer.email }
            : null,
        shipping_address:
            isWeb && customer
                ? {
                      name: `${customer.last_name} ${customer.first_name}`.trim(),
                      address1: words("seed.street"),
                      province: words("seed.province"),
                      country_code: "VN",
                      phone: customer.phone,
                  }
                : null,
        shipping_lines: isWeb ? [{ code: "Standard", title: "Standard", price: shipping, source: "sim" }] : [],
        line_items: [lineOf(sale)],
        fulfillments: [],
        refunds: [],
    }
}

/** The movement of the whole price of an order into the shop. */
export const captureOf = (id: number, order: SapoOrder, at: string): SapoTransaction => ({
    id,
    order_id: order.id,
    amount: order.total_price,
    kind: "capture",
    status: "success",
    gateway: order.gateway,
    currency: "VND",
    created_on: at,
    source_name: order.source_name,
})

/** Counts the orders of a customer anew: a cancelled order counts for nothing. */
export const recount = (state: SapoStore, customerId: number): void => {
    const customer = state.customers.find((candidate) => candidate.id === customerId)
    if (!customer) return
    const orders = state.orders.filter((order) => order.customer?.id === customerId && order.cancelled_on === null)
    const last = orders.at(-1)
    customer.orders_count = orders.length
    customer.total_spent = moneyOf(orders.reduce((sum, order) => sum + amountOf(order.total_price), 0))
    customer.last_order_id = last?.id ?? null
    customer.last_order_name = last?.name ?? null
}
