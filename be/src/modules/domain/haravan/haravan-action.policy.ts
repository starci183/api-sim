import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { HaravanCustomer, HaravanOrder, HaravanStore, HaravanVariant, HaravanProduct } from "./haravan.contracts"
import { HaravanError, HaravanErrorCode } from "./errors/haravan.error"
import { HARAVAN_IDS } from "./haravan.templates"
import {
    haravanCancelOrderSchema,
    haravanCustomerSchema,
    haravanEmptySchema,
    haravanOrderSchema,
    haravanPosSaleSchema,
    haravanProductSchema,
    haravanSignInSchema,
    haravanWebOrderSchema,
    type HaravanReader,
} from "./haravan.schema"
import { emitNotices } from "./haravan-event.policy"
import { cancelOrder, confirmOrder } from "./haravan-order.policy"
import { customerOf, offsetOf, orderOf, recount } from "./haravan-record.policy"
import { shopOf } from "./haravan-shop-info.policy"
import { answerSignIn } from "./haravan-token.policy"
import { HARAVAN_MESSAGES } from "./messages/haravan.messages"

type Context = SimulationContext<HaravanStore>

const refused = (message: string, code: HaravanErrorCode = HaravanErrorCode.InputInvalid): HaravanError =>
    new HaravanError({ code, params: { message } })

const inputOf = <T>(input: unknown, schema: HaravanReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (result.success) return result.data
    throw refused(`Send ${shape}.`)
}

const nextId = (context: Context, kind: keyof typeof HARAVAN_IDS): number =>
    context.nextNumber(kind, offsetOf(context.shop.id) + HARAVAN_IDS[kind] + 100)

/** The customer record of a person, made when the shop does not know them yet. */
const customerFor = (context: Context, profileId: string) => {
    const person = context.profiles.find((profile) => profile.id === profileId)
    if (!person) throw refused("There is no such profile.", HaravanErrorCode.ProfileMissing)
    const known = context.state.customers.find((customer) => customer.email === person.email)
    if (known) return { customer: known, isNew: false }
    const customer = customerOf(nextId(context, "customer"), person, context.now().toISOString())
    context.state.customers.push(customer)
    return { customer, isNew: true }
}

const variantFor = (context: Context, variantId: number | undefined): [HaravanProduct, HaravanVariant] => {
    for (const product of context.state.products)
        for (const variant of product.variants)
            if (variantId === undefined || variant.id === variantId) return [product, variant]
    throw refused("There is no variant with this id.", HaravanErrorCode.VariantMissing)
}

const orderOfInput = (context: Context, id: number): HaravanOrder => {
    const order = context.state.orders.find((candidate) => candidate.id === id)
    if (!order) throw refused("There is no order with this id.", HaravanErrorCode.OrderMissing)
    if (order.cancelled_at !== null) throw refused("This order is cancelled.", HaravanErrorCode.OrderCancelled)
    return order
}

/** What a sale takes: which variant and how many. */
interface Basket {
    readonly variantId?: number | undefined
    readonly quantity?: number | undefined
}

/** Takes the goods, makes the order and counts it for the customer. */
const sell = (
    context: Context,
    source: "web" | "pos",
    customer: HaravanCustomer | null,
    { variantId, quantity = 1 }: Basket,
): HaravanOrder => {
    const [product, variant] = variantFor(context, variantId)
    if (variant.inventory_quantity < quantity) throw refused("Not enough of it is left.", HaravanErrorCode.StockShort)
    variant.inventory_quantity -= quantity
    const order = orderOf({
        id: nextId(context, "order"),
        lineId: nextId(context, "line"),
        shopId: context.shop.id,
        source,
        customer,
        product,
        variant,
        quantity,
        at: context.now().toISOString(),
    })
    context.state.orders.push(order)
    if (customer) recount(context.state, customer.id)
    return order
}

const pay = (context: Context, order: HaravanOrder): void => {
    order.financial_status = "paid"
    order.updated_at = context.now().toISOString()
    order.transactions.push({
        id: nextId(context, "transaction"),
        order_id: order.id,
        kind: "capture",
        gateway: order.gateway,
        amount: order.total_price,
        currency: "VND",
        created_at: order.updated_at,
    })
    if (order.customer) recount(context.state, order.customer.id)
}

/** The goods leave the shop. */
const fulfil = (context: Context, order: HaravanOrder): void => {
    const at = context.now().toISOString()
    Object.assign(order, { fulfillment_status: "fulfilled", updated_at: at })
    order.fulfillments.push({
        id: nextId(context, "fulfillment"),
        order_id: order.id,
        status: "success",
        created_at: at,
    })
}

const webOrder = (input: unknown, context: Context) => {
    const body = inputOf(input, haravanWebOrderSchema, '{"profileId": text, "variantId"?: number, "quantity"?: number}')
    const { customer, isNew } = customerFor(context, body.profileId)
    const order = sell(context, "web", customer, body)
    const created = isNew ? emitNotices(context, ["customers/create"], customer) : []
    return { deliveryIds: [...created, ...emitNotices(context, ["orders/create"], order)], result: order }
}

/**
 * A counter sale is paid and taken along at once. The pages do not say what such an order carries: verified and
 * fulfilled, with the topics of both, is assumed.
 */
const posSale = (input: unknown, context: Context) => {
    const shape = '{"profileId"?: text, "variantId"?: number, "quantity"?: number}'
    const body = inputOf(input, haravanPosSaleSchema, shape)
    const found = body.profileId === undefined ? null : customerFor(context, body.profileId)
    const order = sell(context, "pos", found?.customer ?? null, body)
    pay(context, order)
    fulfil(context, order)
    Object.assign(order, { confirmed_at: order.updated_at, confirmed_status: "confirmed" })
    const created = found?.isNew ? emitNotices(context, ["customers/create"], found.customer) : []
    const made = ["orders/create", "orders/paid", "orders/fulfilled"].flatMap((topic) =>
        emitNotices(context, [topic], order),
    )
    return { deliveryIds: [...created, ...made], result: order }
}

const payment = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, haravanOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    if (order.financial_status === "paid") return { deliveryIds: [], result: order }
    pay(context, order)
    return { deliveryIds: emitNotices(context, ["orders/paid", "orders/updated"], order), result: order }
}

const confirm = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, haravanOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    return { deliveryIds: confirmOrder(order, context), result: order }
}

const ship = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, haravanOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    const isSent = order.fulfillment_status === "fulfilled"
    if (!isSent) fulfil(context, order)
    return { deliveryIds: isSent ? [] : emitNotices(context, ["orders/fulfilled"], order), result: order }
}

const cancel = (input: unknown, context: Context) => {
    const { orderId, reason } = inputOf(input, haravanCancelOrderSchema, '{"orderId": number, "reason"?: text}')
    const order = orderOfInput(context, orderId)
    return { deliveryIds: cancelOrder(order, context, { reason, restock: true }), result: order }
}

/** Gives the money of a paid order back, a cancelled one too. */
const refund = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, haravanOrderSchema, '{"orderId": number}')
    const order = context.state.orders.find(({ id, financial_status }) => id === orderId && financial_status === "paid")
    if (!order) throw refused("There is no paid order with this id.", HaravanErrorCode.PaidOrderMissing)
    order.financial_status = "refunded"
    order.updated_at = context.now().toISOString()
    const id = nextId(context, "transaction")
    const back = { id, order_id: order.id, gateway: order.gateway, amount: order.total_price }
    order.transactions.push({ ...back, kind: "refund", currency: "VND", created_at: order.updated_at })
    return { deliveryIds: emitNotices(context, ["orders/updated"], order), result: order }
}

const customer = (input: unknown, context: Context) => {
    const body = inputOf(input, haravanCustomerSchema, '{"profileId": text, "note"?: text}')
    const { customer: record, isNew } = customerFor(context, body.profileId)
    if (body.note !== undefined) record.note = body.note
    record.updated_at = context.now().toISOString()
    const topic = isNew ? "customers/create" : "customers/update"
    return { deliveryIds: emitNotices(context, [topic], record), result: record }
}

const product = (input: unknown, context: Context) => {
    const { variantId, price } = inputOf(input, haravanProductSchema, '{"variantId": number, "price": number}')
    const [found, variant] = variantFor(context, variantId)
    variant.price = price
    found.updated_at = context.now().toISOString()
    return { deliveryIds: emitNotices(context, ["products/update"], found), result: found }
}

const signIn = (input: unknown, context: Context) => {
    const { requestId, allow, scopes } = inputOf(
        input,
        haravanSignInSchema,
        '{"requestId": text, "allow": true or false}',
    )
    const redirectTo = answerSignIn(context, requestId, allow, scopes)
    if (redirectTo === null) throw refused("This permission page is no longer open.", HaravanErrorCode.PageClosed)
    return { deliveryIds: [], result: { redirectTo } }
}

/** The owner removes the app: its tokens and subscription are over. */
const uninstall = (_: unknown, context: Context) => {
    const deliveryIds = emitNotices(context, ["app/uninstalled"], shopOf(context))
    context.state.grants = []
    context.state.codes = []
    context.state.subscription = null
    return { deliveryIds, result: {} }
}

const example = { profileId: "p-an" }
const exampleOrder = { orderId: HARAVAN_IDS.order + 1 }
/** The counter sale of a fresh shop, the one order already paid. */
const examplePaid = { orderId: HARAVAN_IDS.order + 2 }

/** What the person at the screen does at Haravan. */
export const HARAVAN_ACTIONS: ReadonlyArray<SimulationAction<HaravanStore>> = [
    {
        name: "web-order",
        summary: "A customer orders on the web shop.",
        input: haravanWebOrderSchema,
        example,
        run: webOrder,
    },
    {
        name: "pos-sale",
        summary: "A cashier sells at the counter and is paid.",
        input: haravanPosSaleSchema,
        example,
        run: posSale,
    },
    {
        name: "payment",
        summary: "The money of an order arrives.",
        input: haravanOrderSchema,
        example: exampleOrder,
        run: payment,
    },
    {
        name: "confirm",
        summary: "Staff confirm an order.",
        input: haravanOrderSchema,
        example: exampleOrder,
        run: confirm,
    },
    {
        name: "ship",
        summary: "Staff send the goods of an order.",
        input: haravanOrderSchema,
        example: exampleOrder,
        run: ship,
    },
    {
        name: "cancel",
        summary: "Staff cancel an order; the goods go back.",
        input: haravanCancelOrderSchema,
        example: exampleOrder,
        run: cancel,
    },
    {
        name: "refund",
        summary: "Staff give the money of a paid order back.",
        input: haravanOrderSchema,
        example: examplePaid,
        run: refund,
    },
    {
        name: "customer",
        summary: "Staff add a customer or change their note.",
        input: haravanCustomerSchema,
        example: { profileId: "p-an", note: HARAVAN_MESSAGES.vi["example.note"] ?? "" },
        run: customer,
    },
    {
        name: "product",
        summary: "Staff change the price of a variant.",
        input: haravanProductSchema,
        example: { variantId: HARAVAN_IDS.variant + 1, price: 155_000 },
        run: product,
    },
    {
        name: "sign-in",
        summary: "The owner of the shop answers the permission page the app opened.",
        input: haravanSignInSchema,
        example: { requestId: "the id of a pending permission page", allow: true },
        run: signIn,
    },
    {
        name: "uninstall",
        summary: "The owner removes the app from the shop.",
        input: haravanEmptySchema,
        example: {},
        run: uninstall,
    },
]
