import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { SapoProduct, SapoStore } from "./sapo.contracts"
import { sapoNotFound } from "./sapo-answer.policy"
import { inRange } from "./sapo-list.policy"
import { idIn, sapoCollection, sapoRoute } from "./sapo-route.policy"

const read = "read_products"

const filtered = (products: ReadonlyArray<SapoProduct>, query: URLSearchParams): Array<SapoProduct> => {
    const exact = (name: string, value: string): boolean => (query.get(name) ?? value) === value
    const words = (query.get("query") ?? "").toLocaleLowerCase("vi")
    return products.filter(
        (product) =>
            exact("vendor", product.vendor) &&
            exact("alias", product.alias) &&
            exact("product_type", product.product_type) &&
            exact("published", "true") &&
            product.name.toLocaleLowerCase("vi").includes(words) &&
            // No collection is simulated, so a call that asks for one finds nothing.
            !query.has("collection_id") &&
            inRange(query, "published_on", product.published_on),
    )
}

/** The product and variant calls; `count.json` stands before the path of one product. */
export const SAPO_PRODUCT_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = [
    ...sapoCollection({
        plural: "products",
        singular: "product",
        scope: read,
        all: (state) => state.products,
        filtered,
    }),
    ...sapoRoute("GET", "/products/:id/variants.json", read, ({ params }, { state }) => {
        const product = state.products.find((candidate) => candidate.id === idIn(params.id))
        return product ? { status: 200, json: { variants: product.variants } } : sapoNotFound()
    }),
    ...sapoRoute("GET", "/variants/:id", read, ({ params }, { state }) => {
        const variant = state.products
            .flatMap((product) => product.variants)
            .find((candidate) => candidate.id === idIn(params.id))
        return variant ? { status: 200, json: { variant } } : sapoNotFound()
    }),
]
