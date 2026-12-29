import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { SapoOrder, SapoStore } from "./sapo.contracts"
import { sapoError, sapoInvalid, sapoNotFound } from "./sapo-answer.policy"
import { sapoBody } from "./sapo-body.policy"
import { sapoCancelSchema, type SapoCancelBody } from "./sapo.schema"
import { emitTopics } from "./sapo-event.policy"
import { instantOf } from "./sapo-format.policy"
import { inRange } from "./sapo-list.policy"
import { recount } from "./sapo-record.policy"
import { idIn, sapoCollection, sapoRoute } from "./sapo-route.policy"

const BAD_REQUEST = 400
const read = "read_orders"
const write = "write_orders"

const UNPAID = new Set(["pending", "authorized", "partially_paid", "unpaid"])

const statusMatches = (order: SapoOrder, status: string): boolean => status === "any" || order.status === status

const moneyMatches = (order: SapoOrder, status: string | null): boolean => {
    if (status === null || status === "any") return true
    return status === "unpaid" ? UNPAID.has(order.financial_status) : order.financial_status === status
}

const sentMatches = (order: SapoOrder, status: string | null): boolean => {
    if (status === null || status === "any") return true
    return status === "unfulfilled" ? order.fulfillment_status === null : order.fulfillment_status === status
}

/** The orders the filters of a query let through; without `status` only the open ones, as Sapo says. */
const filtered = (orders: ReadonlyArray<SapoOrder>, query: URLSearchParams): Array<SapoOrder> => {
    const customer = query.get("customer_id")
    return orders.filter(
        (order) =>
            statusMatches(order, query.get("status") ?? "open") &&
            moneyMatches(order, query.get("financial_status")) &&
            sentMatches(order, query.get("fulfillment_status")) &&
            (customer === null || String(order.customer?.id) === customer) &&
            inRange(query, "processed_on", order.processed_on),
    )
}

/** The order a path names, or null. */
const orderAt = (state: SapoStore, text: string | undefined): SapoOrder | null =>
    state.orders.find((order) => order.id === idIn(text)) ?? null

const shown = (order: SapoOrder): SimulationResponse => ({ status: 200, json: { order } })

const touched = (order: SapoOrder, context: SimulationContext<SapoStore>): string => {
    order.modified_on = instantOf(context.now())
    return order.modified_on
}

const restock = (order: SapoOrder, context: SimulationContext<SapoStore>): void => {
    const variants = context.state.products.flatMap((product) => product.variants)
    for (const line of order.line_items) {
        const variant = variants.find(({ id }) => id === line.variant_id)
        if (variant) variant.inventory_quantity += line.quantity
    }
}

/** Cancels an order that is not cancelled yet. */
export const cancelOrder = (
    order: SapoOrder,
    context: SimulationContext<SapoStore>,
    { reason = "other", restock: back = false }: SapoCancelBody,
): Array<string> => {
    order.cancelled_on = touched(order, context)
    order.cancel_reason = reason
    order.status = "cancelled"
    if (back) restock(order, context)
    if (order.customer) recount(context.state, order.customer.id)
    return emitTopics(context, ["orders/cancelled"], order)
}

type OrderWork = (
    order: SapoOrder,
    context: SimulationContext<SapoStore>,
    request: SimulationRequest,
) => SimulationResponse

const onOrder = (action: string, work: OrderWork): ReadonlyArray<SimulationRoute<SapoStore>> =>
    sapoRoute("POST", `/orders/:id/${action}`, write, (request, context) => {
        const order = orderAt(context.state, request.params.id)
        return order ? work(order, context, request) : sapoNotFound()
    })

const closing = (action: string, isClosed: boolean): ReadonlyArray<SimulationRoute<SapoStore>> =>
    onOrder(action, (order, context) => {
        if (order.cancelled_on !== null) return sapoInvalid("base", "The order is cancelled")
        if ((order.closed_on !== null) !== isClosed) {
            const at = touched(order, context)
            order.closed_on = isClosed ? at : null
            order.status = isClosed ? "closed" : "open"
            emitTopics(context, ["orders/updated"], order)
        }
        return shown(order)
    })

const cancel = onOrder("cancel.json", (order, context, request) => {
    const body = sapoBody(request, sapoCancelSchema)
    if (!body) return sapoError(BAD_REQUEST, "The body is not the JSON this call takes")
    if (order.cancelled_on !== null) return sapoInvalid("base", "The order is already cancelled")
    cancelOrder(order, context, body)
    return shown(order)
})

/** The order calls; `count.json` stands before the path of one order. */
export const SAPO_ORDER_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = [
    ...sapoCollection({
        plural: "orders",
        singular: "order",
        scope: read,
        all: (state) => state.orders,
        filtered,
    }),
    ...sapoRoute("GET", "/orders/:id/transactions.json", read, ({ params }, { state }) => {
        const order = orderAt(state, params.id)
        if (!order) return sapoNotFound()
        return {
            status: 200,
            json: { transactions: state.transactions.filter(({ order_id }) => order_id === order.id) },
        }
    }),
    ...closing("close.json", true),
    ...closing("open.json", false),
    ...cancel,
]
