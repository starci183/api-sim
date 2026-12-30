import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { META_SEED_COPY } from "./messages/meta.messages"
import type { MetaLeadForm, MetaPage, MetaState } from "./meta.contracts"
import { SEED_FORM, SEED_PAGE } from "./seed.templates"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

/** The shop whose ids are the fixed ones of the sample. */
const SAMPLE_SHOP = "tiem-mau"

/** What the shop shows on its Page and on Instagram. */
type Shown = Pick<MetaPage, "name" | "category" | "instagramUsername" | "followers">

const shown = (shop: Shop, place: Opening["place"]): Shown => {
    const { name = shop.name, kind = "", followers = 0 } = place ?? {}
    const category = kind === "" ? META_SEED_COPY.pageCategory : kind
    // A real Page always has a category.
    return { name, category, instagramUsername: place?.fields.handle ?? "", followers }
}

/** The Page of a shop with its Instagram account; the ids belong to the shop and never change. */
export const pageOfShop = (shop: Shop, place: Opening["place"]): MetaPage => ({
    id: shop.id === SAMPLE_SHOP ? SEED_PAGE.id : `1${numberFrom(14, "meta-page", shop.id)}`,
    instagramId: shop.id === SAMPLE_SHOP ? SEED_PAGE.instagramId : `1784${numberFrom(13, "meta-instagram", shop.id)}`,
    ...shown(shop, place),
    subscribedFields: [],
})

/** The lead form of a shop's Page. */
export const formOfShop = (shop: Shop, page: MetaPage): MetaLeadForm => ({
    id: shop.id === SAMPLE_SHOP ? SEED_FORM.id : `2${numberFrom(14, "meta-form", shop.id)}`,
    name: SEED_FORM.name,
    pageId: page.id,
})

/** Shows the shop as it is now on its Page. */
export const metaDress = (state: MetaState, shop: Shop, place: Opening["place"]): void => {
    const [page] = state.pages
    if (page) Object.assign(page, shown(shop, place))
}
