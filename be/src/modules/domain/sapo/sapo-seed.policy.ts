import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import { numberFrom, shownShopOf } from "@modules/platform/primitives"
import type { SapoCustomer, SapoProduct, SapoStore } from "./sapo.contracts"
import { instantOf } from "./sapo-format.policy"
import { captureOf, customerOf, namesOf, offsetOf, orderOf, productsOf, recount } from "./sapo-record.policy"
import { SAPO_FIRST_NUMBER, SAPO_IDS, SAPO_SAMPLE_SHOP, SAPO_STORE_ID } from "./sapo.templates"

type Vendor = Required<SimulationVendor<SapoStore>>

type Opening = Parameters<Vendor["seed"]>[1]

const HOUR_MS = 3_600_000
const STORE_DIGITS = 9

const PEOPLE = [
    { name: SEED_NAMES["p-an"], email: "an@example.test", phone: "+84900000001" },
    { name: SEED_NAMES["p-binh"], email: "binh@example.test", phone: "+84900000002" },
]

/** The sample: two customers, an unpaid order of the web shop and a finished sale at the counter. */
const sample = (state: SapoStore, shopId: string, now: Date): void => {
    const offset = offsetOf(shopId)
    const before = (hours: number): string => instantOf(new Date(now.getTime() - hours * HOUR_MS))
    state.customers = PEOPLE.map(({ name, email, phone }, index) =>
        customerOf(offset + SAPO_IDS.customer + index + 1, { ...namesOf(name), email, phone }, before(72)),
    )
    const [first, second] = state.customers
    const [cup, basket] = state.products
    const sold = (index: number, product: SapoProduct | undefined, customer: SapoCustomer | undefined) => {
        const variant = product?.variants[0]
        if (!product || !variant || !customer) return null
        const number = SAPO_FIRST_NUMBER + index
        const ids = { id: offset + SAPO_IDS.order + index, lineId: offset + SAPO_IDS.line + index, number }
        return { ...ids, product, variant, customer }
    }
    const ofWeb = sold(1, cup, first)
    const ofCounter = sold(2, basket, second)
    if (!first || !second || !ofWeb || !ofCounter) return
    const web = orderOf({ ...ofWeb, source: "web", quantity: 2, at: before(20) })
    const counter = orderOf({ ...ofCounter, source: "pos", quantity: 1, at: before(2) })
    Object.assign(counter, {
        financial_status: "paid",
        fulfillment_status: "fulfilled",
        confirmed: true,
        status: "closed",
        closed_on: counter.created_on,
    })
    state.orders = [web, counter]
    state.transactions = [captureOf(offset + SAPO_IDS.transaction + 1, counter, counter.created_on)]
    recount(state, first.id)
    recount(state, second.id)
}

/** Shows the shop as its account says it is now; its id stays the path of its call address. */
export const sapoDress = (state: SapoStore, shop: Opening["shop"], place: Opening["place"]): void => {
    const shown = shownShopOf(shop.name, place)
    Object.assign(state, shown, {
        alias: shop.id,
        account: { id: String(state.storeId), name: shown.name },
    })
}

/** The data a shop starts with: its products, and at the sample shop customers and orders. No app is connected. */
export const sapoSeed = (now: Date, { shop, content, place }: Opening): SapoStore => {
    const state: SapoStore = {
        storeId: shop.id === SAPO_SAMPLE_SHOP ? SAPO_STORE_ID : Number(numberFrom(STORE_DIGITS, "sapo-store", shop.id)),
        name: "",
        logo: null,
        phone: "",
        alias: "",
        domain: "",
        signInRequests: [],
        account: { id: "", name: "" },
        codes: [],
        grants: [],
        webhooks: [],
        customers: [],
        products: productsOf(shop.id, instantOf(now)),
        orders: [],
        transactions: [],
    }
    if (content === "sample") sample(state, shop.id, now)
    sapoDress(state, shop, place)
    return state
}
