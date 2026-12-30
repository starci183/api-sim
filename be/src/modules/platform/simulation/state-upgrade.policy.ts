import { isRecord } from "@modules/platform/primitives"
import { SAMPLE_SHOP } from "./shop.policy"
import { SEED_NAMES, type SimulationShop } from "@modules/platform/simulation-vendor"
import type {
    LoadedWorld,
    StoredDelivery,
    StoredSecrets,
    StoreDocument,
    VendorConnections,
    VendorRecord,
    WorldShop,
} from "./simulation-runtime.contracts"

/** A document, or null when the value is none this release can read. */
export type StateDocument = StoreDocument | null

/** A saved shop; the accounts at vendors are missing in one saved before there were any. */
type SavedShop = Omit<SimulationShop, "places"> & Partial<Pick<SimulationShop, "places">>

/** What a file told of such a shop. */
interface SavedWorldShop extends Omit<WorldShop, "shop"> {
    readonly shop: SavedShop
}

/** A loaded world with such shops. */
interface SavedWorld extends Omit<LoadedWorld, "shops"> {
    readonly shops: ReadonlyArray<SavedWorldShop>
}

/** The saved form with shops. */
interface SavedDocument extends Omit<StoreDocument, "shops" | "world" | "secrets"> {
    readonly shops: ReadonlyArray<SavedShop>
    readonly world: SavedWorld | null
    /** Missing in one saved before an account could hold a secret. */
    readonly secrets?: StoredSecrets
}

/** The saved form before there were shops: one record for each vendor. */
interface OneShopDocument {
    readonly version: 1
    readonly profiles: StoreDocument["profiles"]
    readonly vendors: Readonly<Record<string, VendorRecord>>
}

const isRecordOfVendor = (value: unknown): value is VendorRecord =>
    isRecord(value) &&
    isRecord(value.settings) &&
    isRecord(value.settings.values) &&
    isRecord(value.mode) &&
    isRecord(value.sequences) &&
    Array.isArray(value.deliveries) &&
    "state" in value

const hasPeople = (value: Readonly<Record<string, unknown>>): boolean =>
    Array.isArray(value.profiles) && value.profiles.length > 0

const isOneShopDocument = (value: unknown): value is OneShopDocument =>
    isRecord(value) &&
    value.version === 1 &&
    hasPeople(value) &&
    isRecord(value.vendors) &&
    Object.values(value.vendors).every(isRecordOfVendor)

const isConnections = (value: unknown): value is VendorConnections =>
    isRecord(value) && Object.values(value).every(isRecordOfVendor)

const isDocument = (value: unknown): value is SavedDocument =>
    isRecord(value) &&
    value.version === 2 &&
    hasPeople(value) &&
    Array.isArray(value.shops) &&
    value.shops.length > 0 &&
    isRecord(value.vendors) &&
    Object.values(value.vendors).every(isConnections)

/** Everything of the one shop there was becomes the built-in shop's, keys and data as they stand. */
const withShops = (old: OneShopDocument): StoreDocument => ({
    version: 2,
    profiles: old.profiles,
    shops: [SAMPLE_SHOP],
    world: null,
    secrets: {},
    vendors: Object.fromEntries(
        Object.entries(old.vendors).map(([id, record]) => [
            id,
            {
                [SAMPLE_SHOP.id]: {
                    ...record,
                    deliveries: record.deliveries.map((delivery): StoredDelivery => ({
                        ...delivery,
                        connection: SAMPLE_SHOP.id,
                    })),
                },
            },
        ]),
    ),
})

/** The name the built-in shop had at TikTok before it carried its own: that of a played customer. */
const OLD_TIKTOK_NAME: string = SEED_NAMES["p-an"]

/**
 * The saved shop as this release holds it. One from before the vendors declared accounts has none; it may still have the
 * customer's name at TikTok too, which a name somebody chose since is not taken for.
 */
const withoutGap = (shop: SavedShop): SimulationShop => {
    const { accounts, places } = shop
    if (places) return { ...shop, places }
    const isOld = shop.id === SAMPLE_SHOP.id && accounts.tiktok.name === OLD_TIKTOK_NAME
    const tiktok = isOld ? { ...accounts.tiktok, name: SAMPLE_SHOP.accounts.tiktok.name } : accounts.tiktok
    return { ...shop, accounts: { ...accounts, tiktok }, places: {} }
}

const filled = (document: SavedDocument): StoreDocument => ({
    ...document,
    secrets: document.secrets ?? {},
    shops: document.shops.map((shop) => withoutGap(shop)),
    world: document.world && {
        ...document.world,
        shops: document.world.shops.map((told) => ({ ...told, shop: withoutGap(told.shop) })),
    },
})

/** The saved value as this release holds it; the form before shops is turned into the present one. */
export const readDocument = (value: unknown): StateDocument => {
    if (isDocument(value)) return filled(value)
    return isOneShopDocument(value) ? withShops(value) : null
}
