import { builder, type mock } from "@starci/jest-preset"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type {
    ControlCaller,
    SimulationOptions,
    SimulationLogEntry,
    SimulationStoreService,
} from "@modules/platform/simulation"

type LogDraft = Omit<SimulationLogEntry, "id" | "sequence" | "at" | "requestBody" | "responseBody"> & {
    readonly requestBody: string | Buffer
    readonly responseBody: string | Buffer
}

type StoredDelivery = ReturnType<SimulationStoreService["vendor"]>["deliveries"][number]

type VendorRecord = ReturnType<SimulationStoreService["vendor"]>

type SimulationShop = ReturnType<SimulationStoreService["shop"]>

type ShopVendorAccount = SimulationShop["places"][string]

const account: ShopVendorAccount = {
    name: "Sample shop",
    logo: null,
    cover: null,
    kind: "",
    description: "",
    greeting: "",
    phone: "",
    address: "",
    followers: 0,
    verified: false,
    fields: {},
}

export const BUILT_IN_SHOP: SimulationShop = {
    id: "tiem-mau",
    name: "Sample shop",
    places: {},
    bankAccounts: [{ id: "1", bank: "ACB", number: "0000111122", holder: "SAMPLE", connection: "", balance: 0 }],
}

/** What a shop shows at one vendor when nobody has set it up there, with what is given instead. */
export const samplePlace = (overrides: Partial<ShopVendorAccount> = {}): ShopVendorAccount => ({
    ...account,
    ...overrides,
})

/** What a vendor is seeded with for the built-in shop, with other bank accounts if they are given. */
export const sampleOpening = (
    bankAccounts: SimulationShop["bankAccounts"] = BUILT_IN_SHOP.bankAccounts,
): Parameters<SimulationVendor["seed"]>[1] => ({
    shop: { ...BUILT_IN_SHOP, bankAccounts },
    place: null,
    part: "",
    content: "sample",
})

/** A kit builder of `T`. */
type Build<T> = (overrides?: Partial<T>) => T

/** A vendor with no name of anybody: one key, one choice, no route and no action unless a spec gives them. */
export const simulationVendor: Build<SimulationVendor> = builder<SimulationVendor>({
    id: "sample",
    title: "Sample",
    portOffset: 0,
    realHosts: ["api.vendor.example.com"],
    settings: [
        { key: "apiKey", kind: "secret", initial: { prefix: "key_", hex: 8 } },
        { key: "auth", kind: "choice", choices: ["none", "key"], initial: "key" },
    ],
    webhook: {
        timeoutMs: 2000,
        retryDelaysMs: [60_000, 120_000],
        scheduleIsPublished: true,
        retriesUnreachable: true,
        serialize: (payload) => Buffer.from(JSON.stringify(payload)),
        sign: ({ body, settings, timestampSeconds }) => ({
            headers: {
                "x-sample-time": String(timestampSeconds),
                authorization: `Apikey ${settings.values.apiKey ?? ""}`,
            },
            signedText: `${timestampSeconds}.${body.toString("utf8")}`,
        }),
        judge: (receipt) =>
            receipt.status === 200 ? { ok: true } : { ok: false, failure: "status", retry: receipt.status >= 500 },
    },
    routes: [],
    actions: [],
    seed: (now) => ({ seededAt: now.toISOString(), items: [] }),
    owns: () => true,
    serverError: () => ({ status: 500, json: { error: "server" } }),
    expiredToken: () => ({ status: 401, json: { error: "expired" } }),
    notFound: () => ({ status: 404, json: { error: "unknown" } }),
    expireTokens: () => true,
})

/** The account a shop has at a vendor that knows it by a property id and by a code made from the shop's id. */
export const SAMPLE_ACCOUNT: NonNullable<SimulationVendor["account"]> = {
    shows: ["logo", "address"],
    fields: [
        {
            key: "propertyId",
            pattern: /^\d{6}$/,
            refusal: "The property id must have 6 digits.",
            initial: "100001",
            initialElsewhere: { prefix: "2", digits: 5 },
            identity: true,
        },
        {
            key: "code",
            pattern: /^[a-z0-9-]{1,40}$/,
            refusal: "The code must have small letters, digits or dashes.",
            initial: "sample-code",
            initialElsewhere: (shopId) => `code-${shopId}`,
        },
    ],
    sample: { address: "1 Sample Street" },
}

/** An account with a secret somebody types in besides. */
export const SECRET_ACCOUNT: NonNullable<SimulationVendor["account"]> = {
    ...SAMPLE_ACCOUNT,
    fields: [
        ...SAMPLE_ACCOUNT.fields,
        {
            key: "apiKeySecret",
            pattern: /^[A-Za-z0-9+/=-]{8,64}$/,
            refusal: "The API key secret must have 8 to 64 letters or digits.",
            secret: true,
        },
    ],
}

/** Somebody who may do all, as every person may on a shared installation, which the engine of these options is. */
export const OPERATOR: ControlCaller = { id: "operator" }

/** Two people of an installation where each has their own shops, and an access key of the first. */
export const AN: ControlCaller = { id: "an" }
/** The other person. */
export const BINH: ControlCaller = { id: "binh" }
/** The access key of `AN`. */
export const KEY_OF_AN: ControlCaller = { id: "an", accessKeyId: "key-1" }

/** Options of an engine that keeps nothing on disk and takes free ports. */
export const simulationOptionsBase: SimulationOptions = {
    vendors: [],
    listen: "127.0.0.1",
    publicHost: "127.0.0.1",
    vendorBasePort: 0,
    dataDir: null,
    uiOrigin: "http://127.0.0.1:4900",
    operators: "everyone",
    webhookHosts: [],
    version: "0.0.0",
    slowDelayMs: 0,
    saveDelayMs: 0,
}

/** The same, with overrides. */
export const simulationOptions: Build<SimulationOptions> = builder<SimulationOptions>(simulationOptionsBase)

/** The record of a vendor nobody has touched. */
export const vendorRecord = (overrides: Partial<VendorRecord> = {}): VendorRecord => ({
    state: { items: [] },
    settings: { webhookUrl: "", values: { apiKey: "key_example", auth: "key" } },
    mode: { mode: "normal", errorKind: "before", remaining: null },
    retrySpeed: "real",
    sequences: {},
    deliveries: [],
    ...overrides,
})

/** Makes a mocked store hold the built-in shop alone, which has one connection at every vendor. */
export const withOneShop = (store: ReturnType<typeof mock<SimulationStoreService>>): void => {
    store.shops.mockReturnValue([BUILT_IN_SHOP])
    store.shop.mockReturnValue(BUILT_IN_SHOP)
    store.connection.mockReturnValue(BUILT_IN_SHOP.id)
    store.connections.mockReturnValue([BUILT_IN_SHOP.id])
    store.has.mockReturnValue(true)
    store.place.mockReturnValue(null)
    store.secretsOf.mockReturnValue({})
    store.secretValues.mockReturnValue([])
    store.personalShops.mockReturnValue([])
}

/** A delivery that was not tried yet. */
export const storedDelivery = (overrides: Partial<StoredDelivery> = {}): StoredDelivery => ({
    id: "dlv_1",
    vendor: "sample",
    connection: "tiem-mau",
    type: "thing.made",
    url: "http://127.0.0.1:3000/hook",
    state: "sending",
    attempts: [],
    nextAttemptAt: null,
    scheduleIsPublished: true,
    body: Buffer.from('{"id":1}').toString("base64"),
    event: { type: "thing.made", payload: { id: 1 } },
    retries: 0,
    ...overrides,
})

/** A log line before masking. */
export const logDraft: Build<LogDraft> = builder<LogDraft>({
    vendor: "sample",
    shop: "tiem-mau",
    kind: "api",
    method: "GET",
    target: "/",
    status: 200,
    durationMs: 0,
    mode: "normal",
    requestHeaders: {},
    requestBody: "",
    responseHeaders: {},
    responseBody: "",
    signedText: null,
    deliveryId: null,
    failure: null,
})
