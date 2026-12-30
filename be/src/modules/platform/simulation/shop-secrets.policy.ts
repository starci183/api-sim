import type { ShopVendorAccount, SimulationShop, SimulationVendor } from "@modules/platform/simulation-vendor"
import type { ShopKeyed } from "./shop-input.contracts"
import { entriesOf } from "./shop-input.policy"
import type { AccountSecrets, ShopSecrets, StoredSecrets } from "./simulation-runtime.contracts"
import type { ShownShop } from "./simulation-view.contracts"

type Vendors = ReadonlyArray<SimulationVendor>

/** What a caller or a file gives of one account, as far as it matters here. */
export interface GivenFields {
    /** The values by key. */
    readonly fields?: ShopKeyed<string> | undefined
}

/** The keys of the account at a vendor whose values are secrets. */
const secretKeys = (vendor: SimulationVendor | undefined): Array<string> =>
    (vendor?.account?.fields ?? []).filter((field) => field.secret === true).map(({ key }) => key)

/** The secrets among the values somebody gave, by vendor; an empty one takes the secret away. */
export const givenSecrets = (vendors: Vendors, given: ShopKeyed<GivenFields> | undefined): ShopSecrets =>
    Object.fromEntries(
        entriesOf(given ?? {}).flatMap(([id, { fields }]) => {
            const keys = new Set(secretKeys(vendors.find((vendor) => vendor.id === id)))
            const found = entriesOf(fields ?? {}).filter(([key]) => keys.has(key))
            return found.length === 0 ? [] : [[id, Object.fromEntries(found.map(([key, raw]) => [key, raw.trim()]))]]
        }),
    )

const merged = (old: ShopSecrets, given: ShopSecrets): ShopSecrets =>
    Object.fromEntries(
        Object.keys({ ...old, ...given }).map((id) => [
            id,
            Object.fromEntries(Object.entries({ ...old[id], ...given[id] }).filter(([, value]) => value !== "")),
        ]),
    )

/** The secrets of the shops there are, after what was given; those of a shop that is gone go with it. */
export const keptSecrets = (
    shops: ReadonlyArray<SimulationShop>,
    old: StoredSecrets,
    given: StoredSecrets = {},
): StoredSecrets => Object.fromEntries(shops.map(({ id }) => [id, merged(old[id] ?? {}, given[id] ?? {})]))

/** The account as the vendor's own code reads it: a secret nobody has set is an empty text. */
export const withSecrets = (
    vendor: SimulationVendor,
    place: ShopVendorAccount,
    secrets: AccountSecrets = {},
): ShopVendorAccount => {
    const own = Object.fromEntries(secretKeys(vendor).map((key) => [key, secrets[key] ?? ""]))
    return { ...place, fields: { ...place.fields, ...own } }
}

/** The shop as anybody may see it: of a secret only whether it is set. */
export const shownShop = (vendors: Vendors, shop: SimulationShop, secrets: ShopSecrets): ShownShop => ({
    ...shop,
    places: Object.fromEntries(
        Object.entries(shop.places).map(([id, place]) => {
            const keys = secretKeys(vendors.find((vendor) => vendor.id === id))
            return [
                id,
                { ...place, secrets: Object.fromEntries(keys.map((key) => [key, Boolean(secrets[id]?.[key])])) },
            ]
        }),
    ),
})

/** Every secret there is, for the log to hide. */
export const secretValues = (secrets: StoredSecrets): Array<string> =>
    Object.values(secrets).flatMap((shop) => Object.values(shop).flatMap((account) => Object.values(account)))
