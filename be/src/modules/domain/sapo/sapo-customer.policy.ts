import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { SapoCustomer, SapoStore } from "./sapo.contracts"
import { sapoError, sapoInvalid, sapoNotFound } from "./sapo-answer.policy"
import { sapoBody } from "./sapo-body.policy"
import { sapoCustomerInputSchema } from "./sapo.schema"
import { emitTopics } from "./sapo-event.policy"
import { instantOf } from "./sapo-format.policy"
import { listed, matching, picked } from "./sapo-list.policy"
import { customerOf, offsetOf } from "./sapo-record.policy"
import { idIn, sapoRoute } from "./sapo-route.policy"
import { SAPO_IDS } from "./sapo.templates"

const BAD_REQUEST = 400
const CREATED = 201
const read = "read_customers"
const write = "write_customers"

/** The next free number of a customer of this shop. */
export const nextCustomerId = (context: SimulationContext<SapoStore>): number =>
    context.nextNumber("customer", offsetOf(context.shop.id) + SAPO_IDS.customer + 100)

const unreadable = (): SimulationResponse => sapoError(BAD_REQUEST, "The body is not the JSON this call takes")

const create = (request: SimulationRequest, context: SimulationContext<SapoStore>): SimulationResponse => {
    const body = sapoBody(request, sapoCustomerInputSchema)
    if (!body) return unreadable()
    const { first_name = "", last_name = "", email = "", phone = "", note, tags } = body.customer
    if (first_name === "" && last_name === "" && email === "")
        return sapoInvalid("base", "A customer needs a name or an email")
    const fields = { first_name, last_name, email, phone }
    const customer = customerOf(nextCustomerId(context), fields, instantOf(context.now()))
    customer.note = note ?? null
    customer.tags = tags ?? ""
    context.state.customers.push(customer)
    emitTopics(context, ["customers/create"], customer)
    return { status: CREATED, json: { customer } }
}

const customerAt = (state: SapoStore, text: string | undefined): SapoCustomer | null =>
    state.customers.find((candidate) => candidate.id === idIn(text)) ?? null

const update = (request: SimulationRequest, context: SimulationContext<SapoStore>): SimulationResponse => {
    const customer = customerAt(context.state, request.params.id)
    if (!customer) return sapoNotFound()
    const body = sapoBody(request, sapoCustomerInputSchema)
    if (!body) return unreadable()
    const given = Object.entries(body.customer).filter(([, value]) => value !== undefined)
    Object.assign(customer, Object.fromEntries(given), { modified_on: instantOf(context.now()) })
    emitTopics(context, ["customers/update"], customer)
    return { status: 200, json: { customer } }
}

/** The customer calls; `count.json` stands before the path of one customer. */
export const SAPO_CUSTOMER_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = [
    ...sapoRoute("GET", "/customers.json", read, ({ query }, { state }) => ({
        status: 200,
        json: { customers: listed(state.customers, query) },
    })),
    ...sapoRoute("GET", "/customers/count.json", read, ({ query }, { state }) => ({
        status: 200,
        json: { count: matching(state.customers, query).length },
    })),
    ...sapoRoute("GET", "/customers/:id", read, ({ params, query }, { state }) => {
        const customer = customerAt(state, params.id)
        return customer ? { status: 200, json: { customer: picked(customer, query) } } : sapoNotFound()
    }),
    ...sapoRoute("POST", "/customers.json", write, create),
    ...sapoRoute("PUT", "/customers/:id", write, update),
]
