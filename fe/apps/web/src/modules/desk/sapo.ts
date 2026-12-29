import type { DeskData, DeskReader, DeskWords, SapoStateData } from "@/modules/types"
import { sapoStateOf } from "@/modules/vendor-state"
import { commerceDesk, type CommerceRules, type CommerceShop } from "./commerce"

const RULES: CommerceRules = { vendor: "sapo", approval: "approve", shipsUnapproved: false }

/** Sapo's own names read into the common words. */
const shopOf = (data: SapoStateData): CommerceShop => ({
    orders: data.orders.map((order) => ({
        id: order.id,
        name: order.name,
        isCancelled: order.cancelled_on !== null,
        isApproved: order.confirmed,
        isSent: order.fulfillment_status === "fulfilled",
        financialStatus: order.financial_status,
        sourceName: order.source_name,
        total: Number(order.total_price),
        note: order.note,
        customer: order.customer,
        lines: order.line_items,
    })),
    customers: data.customers.map((each) => ({
        id: each.id,
        first_name: each.first_name,
        last_name: each.last_name,
        phone: each.phone,
        email: each.email,
        note: each.note,
        orders: each.orders_count,
        spent: Number(each.total_spent),
    })),
    variants: data.products.flatMap((product) =>
        product.variants.map((variant) => ({
            id: variant.id,
            product: product.name,
            title: variant.title,
            sku: variant.sku,
            price: Number(variant.price),
            stock: variant.inventory_quantity,
        })),
    ),
})

/** The shop of Sapo: its records as rows, and the parsed records its own screens read. */
export const readSapoDesk: DeskReader = (state, words): DeskData => {
    const data = sapoStateOf(state)
    const desk = data && {
        state: {
            vendor: "sapo" as const,
            data,
            say: (...[key, values]: Parameters<DeskWords>) => words(`app.${key}`, values),
        },
        organization: data.name,
        address: "tiem-mau.mysapo.net/admin",
        shop: shopOf(data),
    }
    return commerceDesk(desk ?? null, RULES, words)
}
