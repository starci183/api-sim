import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import type { SapoCustomer, SapoOrder, SapoProduct, SapoStore, SapoVariant } from "./sapo.contracts"
import { SapoError, SapoErrorCode } from "./errors/sapo.error"
import {
    sapoCancelOrderSchema,
    sapoCustomerSchema,
    sapoEmptySchema,
    sapoOrderSchema,
    sapoPosSaleSchema,
    sapoProductSchema,
    sapoSignInSchema,
    sapoWebOrderSchema,
    type SapoReader,
} from "./sapo.schema"
import { nextCustomerId } from "./sapo-customer.policy"
import { emitTopics } from "./sapo-event.policy"
import { instantOf, moneyOf } from "./sapo-format.policy"
import { answerSignIn } from "./sapo-oauth.policy"
import { cancelOrder } from "./sapo-order.policy"
import { captureOf, customerOf, namesOf, offsetOf, orderOf, recount } from "./sapo-record.policy"
import { storeOf } from "./sapo-store-info.policy"
import { SAPO_FIRST_NUMBER, SAPO_IDS } from "./sapo.templates"
import { SAPO_MESSAGES } from "./messages/sapo.messages"

type Context = SimulationContext<SapoStore>

const refused = (message: string, code: SapoErrorCode = SapoErrorCode.InputInvalid): SapoError =>
    new SapoError({ code, params: { message } })

const inputOf = <T>(input: unknown, schema: SapoReader<T>, shape: string): T => {
    const { data } = schema.safeParse(input)
    return data ?? raise(`Send ${shape}.`)
}

const raise = (message: string, code?: SapoErrorCode): never => {
    throw refused(message, code)
}

const nextId = (context: Context, kind: keyof typeof SAPO_IDS): number => {
    const first = offsetOf(context.shop.id) + SAPO_IDS[kind] + 100
    return context.nextNumber(kind, first)
}

/** A customer of a sale, and whether the shop just learned of them. */
interface Buyer {
    readonly customer: SapoCustomer
    readonly isNew: boolean
}

/** The customer record of a person, made when the shop does not know them yet. */
const customerFor = (context: Context, profileId: string): Buyer => {
    const { name, email, phone } =
        context.profiles.find(({ id }) => id === profileId) ??
        raise("There is no such profile.", SapoErrorCode.ProfileMissing)
    const known = context.state.customers.find((each) => each.email === email)
    const fields = { ...namesOf(name), email, phone: `+${phone}` }
    const customer = known ?? customerOf(nextCustomerId(context), fields, instantOf(context.now()))
    if (!known) context.state.customers.push(customer)
    return { customer, isNew: !known }
}

const variantFor = (context: Context, variantId: number | undefined): [SapoProduct, SapoVariant] => {
    const pairs = context.state.products.flatMap((product) =>
        product.variants.map((variant): [SapoProduct, SapoVariant] => [product, variant]),
    )
    const found = pairs.find(([, variant]) => variantId === undefined || variant.id === variantId)
    return found ?? raise("There is no variant with this id.", SapoErrorCode.VariantMissing)
}

const orderOfInput = (context: Context, id: number): SapoOrder => {
    const order =
        context.state.orders.find((candidate) => candidate.id === id) ??
        raise("There is no order with this id.", SapoErrorCode.OrderMissing)
    return order.cancelled_on === null ? order : raise("This order is cancelled.", SapoErrorCode.OrderCancelled)
}

/** What a sale takes: which variant and how many. */
interface Basket {
    readonly variantId?: number | undefined
    readonly quantity?: number | undefined
}

/** One sale to make: where, to whom and what. */
interface SaleRequest {
    readonly source: "web" | "pos"
    readonly customer: SapoCustomer | null
    readonly basket: Basket
}

/** Takes the goods, makes the order and counts it for the customer. */
const sell = (context: Context, { source, customer, basket }: SaleRequest): SapoOrder => {
    const { variantId, quantity = 1 } = basket
    const [product, variant] = variantFor(context, variantId)
    if (variant.inventory_quantity < quantity) throw refused("Not enough of it is left.", SapoErrorCode.StockShort)
    variant.inventory_quantity -= quantity
    const order = orderOf({
        id: nextId(context, "order"),
        lineId: nextId(context, "line"),
        number: context.nextNumber("number", SAPO_FIRST_NUMBER + context.state.orders.length),
        source,
        customer,
        product,
        variant,
        quantity,
        at: instantOf(context.now()),
    })
    context.state.orders.push(order)
    if (customer) recount(context.state, customer.id)
    return order
}

const pay = (context: Context, order: SapoOrder): void => {
    const at = instantOf(context.now())
    order.financial_status = "paid"
    order.modified_on = at
    context.state.transactions.push(captureOf(nextId(context, "transaction"), order, at))
    if (order.customer) recount(context.state, order.customer.id)
}

/** The money goes back: the order is marked and a refund stands among the transactions. */
const giveBack = (context: Context, order: SapoOrder): void => {
    const at = instantOf(context.now())
    Object.assign(order, { financial_status: "refunded", modified_on: at })
    const paid = captureOf(nextId(context, "transaction"), order, at)
    context.state.transactions.push({ ...paid, kind: "refund" })
}

const fulfil = (context: Context, order: SapoOrder): void => {
    order.fulfillment_status = "fulfilled"
    order.modified_on = instantOf(context.now())
    for (const line of order.line_items) line.fulfillment_status = "fulfilled"
    order.fulfillments.push({
        id: nextId(context, "fulfillment"),
        order_id: order.id,
        status: "success",
        created_on: order.modified_on,
    })
}

const webOrder = (input: unknown, context: Context) => {
    const body = inputOf(input, sapoWebOrderSchema, '{"profileId": text, "variantId"?: number, "quantity"?: number}')
    const { customer, isNew } = customerFor(context, body.profileId)
    const order = sell(context, { source: "web", customer, basket: body })
    const created = isNew ? emitTopics(context, ["customers/create"], customer) : []
    return { deliveryIds: [...created, ...emitTopics(context, ["orders/create"], order)], result: order }
}

/** A counter sale is paid, handed over and closed at once. */
const posSale = (input: unknown, context: Context) => {
    const shape = '{"profileId"?: text, "variantId"?: number, "quantity"?: number}'
    const body = inputOf(input, sapoPosSaleSchema, shape)
    const found = body.profileId === undefined ? null : customerFor(context, body.profileId)
    const order = sell(context, { source: "pos", customer: found?.customer ?? null, basket: body })
    pay(context, order)
    fulfil(context, order)
    order.confirmed = true
    order.closed_on = order.modified_on
    order.status = "closed"
    const created = found?.isNew ? emitTopics(context, ["customers/create"], found.customer) : []
    const topics = ["orders/create", "orders/paid", "orders/fulfilled"]
    return { deliveryIds: [...created, ...emitTopics(context, topics, order)], result: order }
}

const payment = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, sapoOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    if (order.financial_status === "paid") return { deliveryIds: [], result: order }
    pay(context, order)
    const made = emitTopics(context, ["order_transactions/create"], context.state.transactions.at(-1))
    return { deliveryIds: [...made, ...emitTopics(context, ["orders/paid", "orders/updated"], order)], result: order }
}

/** Staff approve an order; that the app is sent exactly `orders/updated` is an assumption. */
const approve = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, sapoOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    if (order.confirmed) return { deliveryIds: [], result: order }
    Object.assign(order, { confirmed: true, modified_on: instantOf(context.now()) })
    return { deliveryIds: emitTopics(context, ["orders/updated"], order), result: order }
}

const ship = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, sapoOrderSchema, '{"orderId": number}')
    const order = orderOfInput(context, orderId)
    if (order.fulfillment_status === "fulfilled") return { deliveryIds: [], result: order }
    fulfil(context, order)
    return { deliveryIds: emitTopics(context, ["orders/fulfilled"], order), result: order }
}

const cancel = (input: unknown, context: Context) => {
    const { orderId, reason } = inputOf(input, sapoCancelOrderSchema, '{"orderId": number, "reason"?: text}')
    const order = orderOfInput(context, orderId)
    return { deliveryIds: cancelOrder(order, context, { reason, restock: true }), result: order }
}

const refund = (input: unknown, context: Context) => {
    const { orderId } = inputOf(input, sapoOrderSchema, '{"orderId": number}')
    const paid = context.state.orders.find(({ id }) => id === orderId)
    const order =
        paid?.financial_status === "paid"
            ? paid
            : raise("There is no paid order with this id.", SapoErrorCode.PaidOrderMissing)
    giveBack(context, order)
    const made = emitTopics(context, ["order_transactions/create"], context.state.transactions.at(-1))
    return { deliveryIds: [...made, ...emitTopics(context, ["orders/updated"], order)], result: order }
}

const customer = (input: unknown, context: Context) => {
    const { profileId, note } = inputOf(input, sapoCustomerSchema, '{"profileId": text, "note"?: text}')
    const found = customerFor(context, profileId)
    Object.assign(found.customer, { note: note ?? found.customer.note, modified_on: instantOf(context.now()) })
    const topic = `customers/${found.isNew ? "create" : "update"}`
    return { deliveryIds: emitTopics(context, [topic], found.customer), result: found.customer }
}

const product = (input: unknown, context: Context) => {
    const { variantId, price } = inputOf(input, sapoProductSchema, '{"variantId": number, "price": number}')
    const [found, variant] = variantFor(context, variantId)
    const at = instantOf(context.now())
    Object.assign(variant, { price: moneyOf(price), modified_on: at })
    found.modified_on = at
    return { deliveryIds: emitTopics(context, ["products/update"], found), result: found }
}

const signIn = (input: unknown, context: Context) => {
    const { requestId, allow, scopes } = inputOf(input, sapoSignInSchema, '{"requestId": text, "allow": true or false}')
    const redirectTo =
        answerSignIn(context, requestId, allow, scopes) ??
        raise("This permission page is no longer open.", SapoErrorCode.PageClosed)
    return { deliveryIds: [], result: { redirectTo } }
}

/** The owner removes the OAuth app: it hears of it, then its tokens and webhooks are gone. */
const uninstall = (_: unknown, context: Context) => {
    const deliveryIds = emitTopics(context, ["app/uninstalled"], storeOf(context))
    context.state.grants = []
    context.state.codes = []
    context.state.webhooks = context.state.webhooks.filter((webhook) => webhook.owner === "private")
    return { deliveryIds, result: {} }
}

const action = (
    name: string,
    summary: string,
    input: SimulationAction<SapoStore>["input"],
    example: SimulationAction<SapoStore>["example"],
    run: SimulationAction<SapoStore>["run"],
): SimulationAction<SapoStore> => ({ name, summary, input, example, run })

const buyer = { profileId: "p-an" }
const anOrder = { orderId: SAPO_IDS.order + 1 }
/** The counter sale of a fresh shop, the one order already paid. */
const aPaidOrder = { orderId: SAPO_IDS.order + 2 }

/** What the person at the screen does at Sapo. */
export const SAPO_ACTIONS: ReadonlyArray<SimulationAction<SapoStore>> = [
    action("web-order", "A customer orders on the web shop.", sapoWebOrderSchema, buyer, webOrder),
    action("pos-sale", "A cashier sells at the counter and is paid.", sapoPosSaleSchema, buyer, posSale),
    action("payment", "The money of an order arrives.", sapoOrderSchema, anOrder, payment),
    action("approve", "Staff approve an order.", sapoOrderSchema, anOrder, approve),
    action("ship", "Staff send the goods of an order.", sapoOrderSchema, anOrder, ship),
    action("cancel", "Staff cancel an order; the goods go back.", sapoCancelOrderSchema, anOrder, cancel),
    action("refund", "Staff give the money of a paid order back.", sapoOrderSchema, aPaidOrder, refund),
    action(
        "customer",
        "Staff add a customer or change their note.",
        sapoCustomerSchema,
        { profileId: "p-an", note: SAPO_MESSAGES.vi["example.note"] ?? "" },
        customer,
    ),
    action(
        "product",
        "Staff change the price of a variant.",
        sapoProductSchema,
        { variantId: SAPO_IDS.variant + 1, price: 155_000 },
        product,
    ),
    action(
        "sign-in",
        "The owner of the shop answers the permission page the app opened.",
        sapoSignInSchema,
        { requestId: "the id of a pending permission page", allow: true },
        signIn,
    ),
    action("uninstall", "The owner removes the app from the shop.", sapoEmptySchema, {}, uninstall),
]
