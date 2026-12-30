/** `/orders`: what a customer ordered and has not yet taken. */
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietOrder, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietDeleted, kiotvietError, kiotvietMissing, kiotvietOk } from "./kiotviet-answer.policy"
import { addCustomer } from "./kiotviet-customer-book.policy"
import { kiotvietChange, kiotvietWrite } from "./kiotviet-input.policy"
import { documentRows } from "./kiotviet-invoice.policy"
import { pageOf } from "./kiotviet-page.policy"
import { kiotvietOrderRoute, kiotvietLookups } from "./kiotviet-route.policy"
import { cancelOrder, changeOrder, completeOrder, isOpen, linesOf, takeOrder } from "./kiotviet-sale.policy"
import { orderChangeSchema, orderCreateSchema } from "./kiotviet.schema"
import { orderView } from "./kiotviet-view.mapper"

type Context = SimulationContext<KiotVietStore>

const list = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const rows = state.orders.map((each) => orderView(state, each))
    return kiotvietOk(pageOf(documentRows(rows, query), query))
}

const one = ({ state }: Context, order: KiotVietOrder | undefined): SimulationResponse =>
    order ? kiotvietOk(orderView(state, order)) : kiotvietMissing("The order")

const byId = ({ state }: Context, id: string | undefined): KiotVietOrder | undefined =>
    state.orders.find((each) => each.id === id)

const create = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietWrite(request, orderCreateSchema, (body) => {
        const { state } = context
        if (!state.branches.some((each) => each.id === body.branchId)) return kiotvietError(400, "Unknown branchId")
        const lines = linesOf(state, body.orderDetails)
        if (!lines) return kiotvietError(400, "Unknown product in orderDetails")
        const given = body.customer
        let customerId = state.customers.find((each) => each.id === given?.id)?.id ?? null
        // a customer with a name and no id is a new one
        if (!customerId && given?.name) customerId = addCustomer(context, given).customer.id
        const { document } = takeOrder(
            context,
            {
                branchId: body.branchId,
                customerId,
                soldById: body.soldById ?? state.users[0]?.id ?? "",
                lines,
                discount: body.discount ?? 0,
                description: body.description ?? "",
                purchaseDate: body.purchaseDate,
            },
            body.totalPayment ?? 0,
        )
        if (body.makeInvoice)
            completeOrder(context, document, { method: body.method ?? "Cash", accountId: body.accountId ?? null })
        return kiotvietOk(orderView(state, document))
    })

const change = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietChange(
        request,
        { thing: byId(context, request.params.id), what: "The order", schema: orderChangeSchema },
        (order, body) => {
            if (!isOpen(order)) return kiotvietError(400, "The order is closed")
            const { orderDetails, soldById, description } = body
            const lines = orderDetails ? linesOf(context.state, orderDetails) : null
            if (orderDetails && !lines) return kiotvietError(400, "Unknown product in orderDetails")
            if (soldById) order.soldById = soldById
            if (description !== undefined && description !== null) order.description = description
            changeOrder(context, order, lines)
            return kiotvietOk(orderView(context.state, order))
        },
    )

const remove = (request: SimulationRequest, context: Context): SimulationResponse => {
    const order = byId(context, request.params.id)
    if (!order) return kiotvietMissing("The order")
    if (!isOpen(order)) return kiotvietError(400, "The order is closed")
    cancelOrder(context, order)
    return kiotvietDeleted("message.deleted")
}

/** The routes of the orders. */
export const KIOTVIET_ORDER_ROUTES: ReadonlyArray<SimulationRoute<KiotVietStore>> = [
    kiotvietOrderRoute("GET", "/orders", list),
    ...kiotvietLookups({ path: "/orders", records: ({ state }) => state.orders, one, route: kiotvietOrderRoute }),
    kiotvietOrderRoute("POST", "/orders", create),
    kiotvietOrderRoute("PUT", "/orders/:id", change),
    kiotvietOrderRoute("DELETE", "/orders/:id", remove),
]
