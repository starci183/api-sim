/** `/customers`: list, one, create, update, delete and the groups. */
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietCustomer, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietDeleted, kiotvietError, kiotvietMissing, kiotvietOk } from "./kiotviet-answer.policy"
import { addCustomer, changeCustomer, isWholeOrganisation, removeCustomer } from "./kiotviet-customer-book.policy"
import { kiotvietChange, kiotvietWrite } from "./kiotviet-input.policy"
import { pageOf } from "./kiotviet-page.policy"
import { kiotvietRoute, kiotvietLookups } from "./kiotviet-route.policy"
import { customerChangeSchema, customerCreateSchema } from "./kiotviet.schema"
import { customerView, groupNames } from "./kiotviet-view.mapper"
import { kiotvietTime } from "./kiotviet-words.policy"

type Context = SimulationContext<KiotVietStore>

const isTrue = (query: URLSearchParams, name: string): boolean => query.get(name)?.toLowerCase() === "true"

const holds = (value: string, wanted: string | null): boolean =>
    !wanted || value.toLocaleLowerCase("vi").includes(wanted.toLocaleLowerCase("vi"))

const list = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const group = query.get("groupId")
    const rows = state.customers
        .filter(
            (each) =>
                holds(each.code, query.get("code")) &&
                holds(each.name, query.get("name")) &&
                holds(each.contactNumber, query.get("contactNumber")) &&
                (!group || each.groupIds.includes(group)),
        )
        // no customer of the simulator is ever stopped
        .filter(() => query.get("isActive")?.toLowerCase() !== "false")
        .map((each) => customerView(state, each, isTrue(query, "includeTotal")))
    const removeId = isTrue(query, "includeRemoveIds") ? state.removedCustomerIds.map(Number) : []
    return kiotvietOk({ ...pageOf(rows, query), removeId })
}

const one = (context: Context, found: KiotVietCustomer | undefined): SimulationResponse =>
    found
        ? kiotvietOk({ ...customerView(context.state, found, true), groups: groupNames(context.state, found) })
        : kiotvietMissing("The customer")

const byId = (context: Context, id: string | undefined): KiotVietCustomer | undefined =>
    context.state.customers.find((each) => each.id === id)

const create = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietWrite(request, customerCreateSchema, ({ code, ...fields }) => {
        if (!isWholeOrganisation(fields)) return kiotvietError(400, "An organisation needs organization and taxCode")
        if (code && context.state.customers.some((each) => each.code === code))
            return kiotvietError(400, "The customer code is taken")
        const { customer } = addCustomer(context, fields, code)
        return kiotvietOk(customerView(context.state, customer, false))
    })

const change = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietChange(
        request,
        { thing: byId(context, request.params.id), what: "The customer", schema: customerChangeSchema },
        (customer, body) => {
            changeCustomer(context, customer, body)
            return kiotvietOk(customerView(context.state, customer, false))
        },
    )

const remove = (request: SimulationRequest, context: Context): SimulationResponse => {
    const customer = byId(context, request.params.id)
    if (!customer) return kiotvietMissing("The customer")
    removeCustomer(context, customer)
    return kiotvietDeleted("message.deleted")
}

const groups = (_request: SimulationRequest, { state }: Context): SimulationResponse =>
    kiotvietOk({
        total: state.groups.length,
        data: state.groups.map((group) => ({
            id: Number(group.id),
            name: group.name,
            createdDate: kiotvietTime(group.createdDate),
            createdBy: Number(state.users[0]?.id ?? 0),
            retailerId: state.retailerId,
            discount: 0,
            customerGroupDetails: state.customers
                .filter((customer) => customer.groupIds.includes(group.id))
                .map((customer) => ({
                    id: Number(customer.id),
                    customerId: Number(customer.id),
                    groupId: Number(group.id),
                })),
        })),
    })

/** The routes of the customers; the fixed paths stand before `:id`. */
export const KIOTVIET_CUSTOMER_ROUTES: ReadonlyArray<SimulationRoute<KiotVietStore>> = [
    kiotvietRoute("GET", "/customers", list),
    kiotvietRoute("GET", "/customers/group", groups),
    ...kiotvietLookups({ path: "/customers", records: ({ state }) => state.customers, one }),
    kiotvietRoute("POST", "/customers", create),
    kiotvietRoute("PUT", "/customers/:id", change),
    kiotvietRoute("DELETE", "/customers/:id", remove),
]
