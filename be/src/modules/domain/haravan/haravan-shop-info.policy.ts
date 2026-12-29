import type { SimulationContext, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { HaravanStore } from "./haravan.contracts"
import { haravanRoute } from "./haravan-route.policy"

/** The shop as `shop.json` shows it. */
export interface HaravanShopView {
    /** The number of the organisation. */
    readonly id: number
    /** The name of the shop. */
    readonly name: string
    /** Its address. */
    readonly domain: string
    /** Its mail. */
    readonly email: string
    /** Its phone. */
    readonly phone: string
    /** The money it sells in. */
    readonly currency: string
    /** Where it is. */
    readonly country_code: string
}

/** `shop.json`: the shop as the store's own admin knows it. */
export const shopOf = ({ state, shop }: SimulationContext<HaravanStore>): HaravanShopView => ({
    id: state.orgId,
    name: state.name,
    domain: state.domain,
    email: `${shop.id}@example.test`,
    phone: state.phone,
    currency: "VND",
    country_code: "VN",
})

/** The shop call. */
export const HARAVAN_SHOP_ROUTE: SimulationRoute<HaravanStore> = haravanRoute(
    "GET",
    "/com/shop.json",
    "com.read_orders",
    (_, context) => ({ status: 200, json: { shop: shopOf(context) } }),
)
