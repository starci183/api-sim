import type { ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { HaravanPlace } from "./haravan-scenario.contracts"

type Step = ScenarioStepAt<HaravanPlace>

const APP_TAKES_MS = 10_000

/** The customer orders one of the first variant on the web shop. */
export const haravanOrders = (title: ScenarioWords): Step => ({
    do: "web-order",
    title,
    input: ({ customer }) => ({ profileId: customer }),
})

/** The customer orders all that is left of the last variant; nothing is done when none is. */
export const haravanBuysTheRest = (title: ScenarioWords): Step => ({
    do: "web-order",
    title,
    input: ({ customer, state }) => {
        const variant = state.products.at(-1)?.variants.at(-1)
        if (!variant || variant.inventory_quantity < 1) return null
        return { profileId: customer, variantId: variant.id, quantity: variant.inventory_quantity }
    },
})

/** The money of the newest order arrives, or goes back. */
export const haravanMoney = (action: "payment" | "refund", title: ScenarioWords): Step => ({
    do: action,
    title,
    input: ({ state }) => {
        const order = state.orders.at(-1)
        return order ? { orderId: order.id } : null
    },
})

/** Staff cancel the newest order, at the customer's word. */
export const haravanCancels = (title: ScenarioWords): Step => ({
    do: "cancel",
    title,
    input: ({ state }) => {
        const order = state.orders.at(-1)
        return order ? { orderId: order.id, reason: "customer" } : null
    },
})

/** The app takes the webhooks of what was done last. */
export const haravanTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})
