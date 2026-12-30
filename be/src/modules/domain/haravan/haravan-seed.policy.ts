import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import { numberFrom, shownShopOf } from "@modules/platform/primitives"
import type { HaravanStore } from "./haravan.contracts"
import { HARAVAN_IDS, HARAVAN_ORG_ID, HARAVAN_SAMPLE_SHOP } from "./haravan.templates"
import { customerOf, offsetOf, orderOf, productsOf, recount } from "./haravan-record.policy"

type Vendor = Required<SimulationVendor<HaravanStore>>

type Opening = Parameters<Vendor["seed"]>[1]

const HOUR_MS = 3_600_000
const ORG_DIGITS = 9

const PEOPLE = [
    { name: SEED_NAMES["p-an"], email: "an@example.test", phone: "84900000001" },
    { name: SEED_NAMES["p-binh"], email: "binh@example.test", phone: "84900000002" },
]

/** The sample: two customers, an unpaid order of the web shop and a paid sale at the counter. */
const sample = (state: HaravanStore, shopId: string, now: Date): void => {
    const offset = offsetOf(shopId)
    const before = (hours: number): string => new Date(now.getTime() - hours * HOUR_MS).toISOString()
    state.customers = PEOPLE.map((person, index) =>
        customerOf(offset + HARAVAN_IDS.customer + index + 1, person, before(72)),
    )
    const [first, second] = state.customers
    const [cup, basket] = state.products
    const [blue] = cup?.variants ?? []
    const [small] = basket?.variants ?? []
    if (!first || !second || !cup || !basket || !blue || !small) return
    const sale = (index: number) => ({
        id: offset + HARAVAN_IDS.order + index,
        lineId: offset + HARAVAN_IDS.line + index,
        shopId,
    })
    const web = orderOf({
        ...sale(1),
        source: "web",
        customer: first,
        product: cup,
        variant: blue,
        quantity: 2,
        at: before(20),
    })
    const counter = orderOf({
        ...sale(2),
        source: "pos",
        customer: second,
        product: basket,
        variant: small,
        quantity: 1,
        at: before(2),
    })
    Object.assign(counter, {
        financial_status: "paid",
        fulfillment_status: "fulfilled",
        confirmed_at: counter.created_at,
        confirmed_status: "confirmed",
    })
    counter.fulfillments.push({
        id: offset + HARAVAN_IDS.fulfillment + 1,
        order_id: counter.id,
        status: "success",
        created_at: counter.created_at,
    })
    counter.transactions.push({
        id: offset + HARAVAN_IDS.transaction + 1,
        order_id: counter.id,
        kind: "capture",
        gateway: counter.gateway,
        amount: counter.total_price,
        currency: "VND",
        created_at: counter.created_at,
    })
    state.orders = [web, counter]
    recount(state, first.id)
    recount(state, second.id)
}

/** Shows the shop as its account says it is now. */
export const haravanDress = (state: HaravanStore, shop: Opening["shop"], place: Opening["place"]): void => {
    const shown = shownShopOf(shop.name, place)
    Object.assign(state, shown, {
        account: { id: String(state.orgId), name: shown.name },
    })
}

/** The data a shop starts with: its products, and at the sample shop customers and orders. No app is connected. */
export const haravanSeed = (now: Date, { shop, content, place }: Opening): HaravanStore => {
    const state: HaravanStore = {
        orgId:
            shop.id === HARAVAN_SAMPLE_SHOP ? HARAVAN_ORG_ID : Number(numberFrom(ORG_DIGITS, "haravan-org", shop.id)),
        name: "",
        logo: null,
        phone: "",
        domain: "",
        bucket: { level: 0, at: now.getTime() },
        signInRequests: [],
        account: { id: "", name: "" },
        codes: [],
        grants: [],
        subscription: null,
        customers: [],
        products: productsOf(shop.id, now),
        orders: [],
    }
    if (content === "sample") sample(state, shop.id, now)
    haravanDress(state, shop, place)
    return state
}
