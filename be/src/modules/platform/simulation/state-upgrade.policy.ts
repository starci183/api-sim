import { isRecord } from "@modules/platform/primitives"
import { SAMPLE_SHOP } from "./shop.policy"
import type {
    StoredDelivery,
    StoredSecrets,
    StoreDocument,
    VendorConnections,
    VendorRecord,
} from "./simulation-runtime.contracts"

/** A document, or null when the value is none this release can read. */
export type StateDocument = StoreDocument | null

/** The saved form with shops. */
interface SavedDocument extends Omit<StoreDocument, "secrets"> {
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

const filled = (document: SavedDocument): StoreDocument => ({ ...document, secrets: document.secrets ?? {} })

/** The saved value as this release holds it; the form before shops is turned into the present one. */
export const readDocument = (value: unknown): StateDocument => {
    if (isDocument(value)) return filled(value)
    return isOneShopDocument(value) ? withShops(value) : null
}
