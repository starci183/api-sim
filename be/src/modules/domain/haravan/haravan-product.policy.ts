import { commaList } from "@modules/platform/primitives"
import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { HaravanProduct, HaravanStore } from "./haravan.contracts"
import { haravanNotFound } from "./haravan-answer.policy"
import { inRange } from "./haravan-list.policy"
import { haravanCollection, haravanRoute } from "./haravan-route.policy"

const read = "com.read_products"

const idOf = (text: string | undefined): number => Number((text ?? "").replace(/\.json$/, ""))

const filtered = (products: ReadonlyArray<HaravanProduct>, query: URLSearchParams): Array<HaravanProduct> => {
    const exact = (name: string, value: string): boolean => (query.get(name) ?? value) === value
    const skus = commaList(query.get("sku"))
    return products.filter(
        (product) =>
            exact("vendor", product.vendor) &&
            exact("handle", product.handle) &&
            exact("product_type", product.product_type) &&
            (skus === null || product.variants.some((variant) => skus.includes(variant.sku))) &&
            // No collection and no bar code is simulated, so a call that asks for one finds nothing.
            !query.has("collection_id") &&
            !query.has("barcode") &&
            inRange(query, "published_at", product.published_at),
    )
}

const productAt = (state: HaravanStore, text: string | undefined): HaravanProduct | null =>
    state.products.find((product) => product.id === idOf(text)) ?? null

/** The product and variant calls; `count.json` stands before the path of one product. */
export const HARAVAN_PRODUCT_ROUTES: ReadonlyArray<SimulationRoute<HaravanStore>> = [
    ...haravanCollection({
        plural: "products",
        singular: "product",
        scope: read,
        all: (state) => state.products,
        filtered,
    }),
    haravanRoute("GET", "/com/products/:id/variants.json", read, ({ params }, { state }) => {
        const product = productAt(state, params.id)
        return product ? { status: 200, json: { variants: product.variants } } : haravanNotFound()
    }),
    haravanRoute("GET", "/com/variants/:id", read, ({ params }, { state }) => {
        const id = idOf(params.id)
        const variant = state.products.flatMap((product) => product.variants).find((candidate) => candidate.id === id)
        return variant ? { status: 200, json: { variant } } : haravanNotFound()
    }),
]
