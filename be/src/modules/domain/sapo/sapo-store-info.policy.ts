import type { SimulationContext, SimulationRoute } from "@modules/platform/simulation"
import type { SapoStore } from "./sapo.contracts"
import { sapoRoute } from "./sapo-route.policy"

/** The shop as `store.json` shows it. */
export interface SapoStoreView {
    /** The number of the store. */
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

/** `store.json`: the shop as its admin knows it. */
export const storeOf = ({ state, origin }: SimulationContext<SapoStore>): SapoStoreView => ({
    id: state.storeId,
    name: state.name,
    domain: `${new URL(origin).host}/${state.alias}`,
    email: `${state.alias}@example.test`,
    phone: "0900000000",
    currency: "VND",
    country_code: "VN",
})

/** The store call. */
export const SAPO_STORE_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = sapoRoute(
    "GET",
    "/store.json",
    "",
    (_, context) => ({ status: 200, json: { store: storeOf(context) } }),
)
