import { isWithin } from "@modules/platform/primitives"
import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { HaravanCustomer, HaravanStore } from "./haravan.contracts"
import { haravanNotFound } from "./haravan-answer.policy"
import { listed, matching, pageOf, picked } from "./haravan-list.policy"
import { haravanRoute } from "./haravan-route.policy"

const read = "com.read_customers"

const found = (customers: ReadonlyArray<HaravanCustomer>, query: URLSearchParams): Array<HaravanCustomer> => {
    const words = (query.get("query") ?? "").toLocaleLowerCase("vi")
    const since = Date.parse(query.get("created_at_min") ?? "")
    return customers
        .filter(
            (customer) =>
                isWithin(Date.parse(customer.created_at), since, Number.NaN) &&
                [`${customer.last_name} ${customer.first_name}`, customer.email, customer.phone].some((value) =>
                    value.toLocaleLowerCase("vi").includes(words),
                ),
        )
        .sort((left, right) => Date.parse(right.last_order_date ?? "0") - Date.parse(left.last_order_date ?? "0"))
}

/** The customer calls; `count.json` and `search.json` stand before the path of one customer. */
export const HARAVAN_CUSTOMER_ROUTES: ReadonlyArray<SimulationRoute<HaravanStore>> = [
    haravanRoute("GET", "/com/customers.json", read, ({ query }, { state }) => ({
        status: 200,
        json: { customers: listed(state.customers, query) },
    })),
    haravanRoute("GET", "/com/customers/count.json", read, ({ query }, { state }) => ({
        status: 200,
        json: { count: matching(state.customers, query).length },
    })),
    haravanRoute("GET", "/com/customers/search.json", read, ({ query }, { state }) => ({
        status: 200,
        json: { customers: pageOf(found(state.customers, query), query).map((each) => picked(each, query)) },
    })),
    haravanRoute("GET", "/com/customers/:id", read, ({ params, query }, { state }) => {
        const id = Number((params.id ?? "").replace(/\.json$/, ""))
        const customer = state.customers.find((candidate) => candidate.id === id)
        return customer ? { status: 200, json: { customer: picked(customer, query) } } : haravanNotFound()
    }),
]
