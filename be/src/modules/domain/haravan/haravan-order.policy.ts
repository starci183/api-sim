import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { HaravanOrder, HaravanStore } from "./haravan.contracts"
import { haravanError, haravanNotFound, haravanUnprocessable } from "./haravan-answer.policy"
import { haravanBody } from "./haravan-body.policy"
import { haravanCancelSchema, haravanUpdateSchema, type HaravanCancelBody } from "./haravan.schema"
import { emitNotices } from "./haravan-event.policy"
import { inRange } from "./haravan-list.policy"
import { recount } from "./haravan-record.policy"
import { haravanCollection, haravanRoute } from "./haravan-route.policy"

const BAD_REQUEST = 400

const FULFILLMENT: Readonly<Record<string, string>> = {
    unshipped: "notfulfilled",
    shipped: "fulfilled",
    partial: "partial",
}

const statusMatches = (order: HaravanOrder, status: string): boolean => {
    if (status === "open") return order.closed_at === null && order.cancelled_at === null
    if (status === "closed") return order.closed_at !== null
    return status !== "cancelled" || order.cancelled_at !== null
}

/** The orders the filters of a query let through; without `status` every order, an assumption. */
const filtered = (orders: ReadonlyArray<HaravanOrder>, query: URLSearchParams): Array<HaravanOrder> => {
    const money = query.get("financial_status")
    const sent = query.get("fulfillment_status")
    return orders.filter(
        (order) =>
            statusMatches(order, query.get("status") ?? "any") &&
            (money === null || order.financial_status === money) &&
            (sent === null || order.fulfillment_status === (FULFILLMENT[sent] ?? sent)) &&
            inRange(query, "processed_at", order.created_at),
    )
}

/** The order a path names, as `123.json` or `123`, or null. */
export const orderAt = (state: HaravanStore, text: string | undefined): HaravanOrder | null => {
    const id = Number((text ?? "").replace(/\.json$/, ""))
    return state.orders.find((order) => order.id === id) ?? null
}

type OrderWork = (
    order: HaravanOrder,
    context: SimulationContext<HaravanStore>,
    request: SimulationRequest,
) => SimulationResponse

const shown = (order: HaravanOrder): SimulationResponse => ({ status: 200, json: { order } })

/** A call on one order of the shop, by its id in the path. */
const onOrder = (method: "POST" | "PUT", pattern: string, work: OrderWork): SimulationRoute<HaravanStore> =>
    haravanRoute(method, pattern, "com.write_orders", (request, context) => {
        const order = orderAt(context.state, request.params.id)
        return order ? work(order, context, request) : haravanNotFound()
    })

const touched = (order: HaravanOrder, context: SimulationContext<HaravanStore>): string => {
    order.updated_at = context.now().toISOString()
    return order.updated_at
}

/** Confirms an order; a second time changes nothing, a cancelled one is refused. */
export const confirmOrder = (order: HaravanOrder, context: SimulationContext<HaravanStore>): Array<string> => {
    if (order.confirmed_at !== null) return []
    order.confirmed_at = touched(order, context)
    order.confirmed_status = "confirmed"
    return emitNotices(context, ["orders/updated"], order)
}

const restock = (order: HaravanOrder, context: SimulationContext<HaravanStore>): void => {
    for (const line of order.line_items) {
        const variant = context.state.products
            .flatMap((product) => product.variants)
            .find(({ id }) => id === line.variant_id)
        if (variant) variant.inventory_quantity += line.quantity
    }
}

/** Cancels an order that is not cancelled yet. */
export const cancelOrder = (
    order: HaravanOrder,
    context: SimulationContext<HaravanStore>,
    { reason = "other", note, restock: back = false }: HaravanCancelBody,
): Array<string> => {
    order.cancelled_at = touched(order, context)
    order.cancelled_status = "cancelled"
    order.cancel_reason = reason
    if (note !== undefined) order.note = note
    if (back) restock(order, context)
    if (order.customer) recount(context.state, order.customer.id)
    return emitNotices(context, ["orders/cancelled"], order)
}

const confirm = onOrder("POST", "/com/orders/:id/confirm.json", (order, context) => {
    if (order.cancelled_at !== null) return haravanUnprocessable("The order is cancelled")
    confirmOrder(order, context)
    return shown(order)
})

const cancel = onOrder("POST", "/com/orders/:id/cancel.json", (order, context, request) => {
    const body = haravanBody(request, haravanCancelSchema)
    if (!body) return haravanError(BAD_REQUEST, "The body is not the JSON this call takes")
    if (order.cancelled_at !== null) return haravanUnprocessable("The order is already cancelled")
    cancelOrder(order, context, body)
    return shown(order)
})

const closing = (pattern: string, isClosed: boolean): SimulationRoute<HaravanStore> =>
    onOrder("POST", pattern, (order, context) => {
        if ((order.closed_at !== null) !== isClosed) {
            const at = touched(order, context)
            order.closed_at = isClosed ? at : null
            order.closed_status = isClosed ? "closed" : "unclosed"
            emitNotices(context, ["orders/updated"], order)
        }
        return shown(order)
    })

const update = onOrder("PUT", "/com/orders/:id", (order, context, request) => {
    const body = haravanBody(request, haravanUpdateSchema)
    if (!body) return haravanError(BAD_REQUEST, "The body is not the JSON this call takes")
    if (body.order.note !== undefined) order.note = body.order.note
    if (body.order.tags !== undefined) order.tags = body.order.tags
    touched(order, context)
    emitNotices(context, ["orders/updated"], order)
    return shown(order)
})

const read = "com.read_orders"

/** The order calls; `count.json` stands before the path of one order. */
export const HARAVAN_ORDER_ROUTES: ReadonlyArray<SimulationRoute<HaravanStore>> = [
    ...haravanCollection({
        plural: "orders",
        singular: "order",
        scope: read,
        all: (state) => state.orders,
        filtered,
    }),
    confirm,
    cancel,
    closing("/com/orders/:id/close.json", true),
    closing("/com/orders/:id/open.json", false),
    update,
]
