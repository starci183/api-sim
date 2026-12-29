import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { SapoPlace } from "./sapo-scenario.contracts"

type Moment = ScenarioMoment<SapoPlace["state"]>

type Step = ScenarioStepAt<SapoPlace>

/** An action on one order. */
interface OnOrder {
    readonly orderId: number
}

const WAIT_FOR_APP_MS = 10_000

/** The newest order of the store as an action names it, or nothing to do. */
const newest = ({ state }: Moment): OnOrder | null => {
    const id = state.orders.at(-1)?.id
    return id === undefined ? null : { orderId: id }
}

/** Whether an app of the store made a webhook; the data is read as it comes, unnamed. */
export const isHooked = (state: unknown): boolean =>
    typeof state === "object" &&
    state !== null &&
    "webhooks" in state &&
    Array.isArray(state.webhooks) &&
    state.webhooks.length > 0

/** The customer orders on the web shop. */
export const sapoWebOrder = (title: ScenarioWords): Step => ({
    do: "web-order",
    title,
    input: ({ customer }) => ({ profileId: customer }),
})

/** The customer buys at the counter. */
export const sapoCounterSale = (title: ScenarioWords): Step => ({
    do: "pos-sale",
    title,
    input: ({ customer }) => ({ profileId: customer }),
})

/** The counter sells every piece left of the last variant; with none left nothing is done. */
export const sapoSellsOut = (title: ScenarioWords): Step => ({
    do: "pos-sale",
    title,
    input: ({ customer, state }) => {
        const { id = 0, inventory_quantity: left = 0 } = state.products.at(-1)?.variants.at(-1) ?? {}
        return left < 1 ? null : { profileId: customer, variantId: id, quantity: left }
    },
})

/** The money of the newest order arrives. */
export const sapoPaid = (title: ScenarioWords): Step => ({ do: "payment", title, input: newest })

/** The money of the newest order goes back. */
export const sapoRefunded = (title: ScenarioWords): Step => ({ do: "refund", title, input: newest })

/** The newest order is cancelled for want of goods. */
export const sapoOutOfStock = (title: ScenarioWords): Step => ({
    do: "cancel",
    title,
    input: (moment) => {
        const order = newest(moment)
        return order && { ...order, reason: "inventory" }
    },
})

/** The app takes what was just sent. */
export const sapoHeard = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: WAIT_FOR_APP_MS,
    title,
})
