import type {
    ShopContent,
    SimulationShop,
    SimulationAppSettings,
    SimulationEvent,
    SimulationProfile,
} from "@modules/platform/simulation-vendor"
import type {
    SimulationDelivery,
    SimulationModeSetting,
    SimulationRetrySpeed,
    VendorTraits,
} from "./simulation-view.contracts"

/** A delivery as the engine keeps it: what the screens see, plus the bytes and the event a later try needs. */
export interface StoredDelivery extends Omit<SimulationDelivery, "retriesLeft" | "shop"> {
    /** The connection it belongs to, whose keys sign every try. */
    readonly connection: string
    /** Where the delivery stands; the sender changes it between tries. */
    state: SimulationDelivery["state"]
    /** The tries so far; the sender replaces the list after each one. */
    attempts: SimulationDelivery["attempts"]
    /** The simulated ISO instant of the next retry, or null. */
    nextAttemptAt: string | null
    /** The serialised body of the next or the last try, base64; a planned retry may carry its number. */
    body: string
    /** The event as the vendor emitted it. */
    readonly event: SimulationEvent
    /** How many retries have been scheduled. */
    retries: number
}

/** Everything the engine keeps about one connection: one shop at one vendor. */
export interface VendorRecord {
    /** The vendor's own data, as its `seed` made it and its handlers changed it. */
    state: unknown
    /** The webhook address and test keys of the app. */
    settings: SimulationAppSettings
    /** The behaviour mode now set. */
    mode: SimulationModeSetting
    /** How fast retries run. */
    retrySpeed: SimulationRetrySpeed
    /** The last number given out by name, for `nextNumber`. */
    sequences: Record<string, number>
    /** The webhooks of the vendor with their tries. */
    deliveries: Array<StoredDelivery>
}

/** A shop as a loaded file tells it. */
export interface WorldShop {
    /** The shop. */
    readonly shop: SimulationShop
    /** What happened there; each `at` is as the file gave it, a moment or a time before the load. */
    readonly content: ShopContent
}

/** A loaded world, kept to return to. */
export interface LoadedWorld {
    /** What the file calls itself; empty when it says nothing. */
    readonly name: string
    /** The people of the file. */
    readonly people: ReadonlyArray<SimulationProfile>
    /** The shops of the file, in its order. */
    readonly shops: ReadonlyArray<WorldShop>
}

/** The records of one vendor by connection. */
export type VendorConnections = Record<string, VendorRecord>

/** The secret values of one account by key; one that is not set is absent. */
export interface AccountSecrets {
    readonly [key: string]: string
}

/** The secrets of one shop by vendor. */
export interface ShopSecrets {
    readonly [vendor: string]: AccountSecrets
}

/** The secrets people typed in, by shop: kept apart from the shops, so nothing that shows a shop can show them. */
export interface StoredSecrets {
    readonly [shop: string]: ShopSecrets
}

/** The saved file. */
export interface StoreDocument {
    /** The format of the saved file; version 1, which knew one shop, is turned into this one when it is read. */
    readonly version: 2
    /** The made-up people, at least one. */
    profiles: Array<SimulationProfile>
    /** The shops, at least one; the first is meant wherever none is named. */
    shops: Array<SimulationShop>
    /** The world a reset returns to; null for the built-in sample. */
    world: LoadedWorld | null
    /** The connections of each vendor, by the vendor's id. */
    vendors: Record<string, VendorConnections>
    /** The secrets of the accounts at vendors; a reset or a load leaves those of a shop that stays, like its keys. */
    secrets: StoredSecrets
}

/** Which connection a control call means; the first shop, and its first part, when absent. */
export interface ConnectionChoice {
    /** The id of a shop. */
    readonly shop?: string | undefined
    /** The id of a bank account of that shop, at a vendor with a connection for each. */
    readonly account?: string | undefined
}

/** What a reset is about; everything when both are absent. */
export interface ResetChoice {
    /** One vendor. */
    readonly vendor?: string | undefined
    /** One shop. */
    readonly shop?: string | undefined
}

/** One vendor in the list of the control API. */
export interface VendorSummary extends VendorTraits {
    /** The vendor id. */
    readonly id: string
    /** The id of the shop this is about. */
    readonly shop: string
    /** The display name of the vendor. */
    readonly title: string
    /** The local base URL of its port. */
    readonly origin: string
    /** The mode now set. */
    readonly mode: SimulationModeSetting
    /** How fast its webhook retries run. */
    readonly retrySpeed: SimulationRetrySpeed
    /** Where its webhooks go; empty when none is set. */
    readonly webhookUrl: string
}

/** The simulated time and how far it was moved. */
export interface ClockView {
    /** The simulated time, ISO. */
    readonly now: string
    /** How far it is ahead of the real time, in milliseconds. */
    readonly offsetMs: number
}

/** The answer of the health call of the control API. */
export interface SimulationHealth {
    /** Always `ok`: an app that cannot serve does not answer. */
    readonly status: "ok"
    /** The version of the running simulator, from its options. */
    readonly version: string
}

/** Real host, as `https://<host>`, to the local origin that stands in for it. */
export interface OriginTable {
    readonly [origin: string]: string
}

/** A `Host` header and the names it may carry besides those of this machine. */
export interface HostCall {
    /** The `Host` header of the call, if it had one. */
    readonly header: string | undefined
    /** The public host name the simulator was given. */
    readonly publicHost: string
    /** Further names that are accepted, such as the vendor's real hosts. */
    readonly others: ReadonlyArray<string>
}

/** A plain yes. */
export interface Done {
    /** Always `ok`; a failure is an error instead. */
    readonly status: "ok"
}

/** The fields of a profile a caller may give. */
export interface ProfileInput {
    /** The person's full name. */
    readonly name?: string
    /** Their e-mail address. */
    readonly email?: string
    /** Their phone number. */
    readonly phone?: string
    /** The avatar colour, by name. */
    readonly color?: string
}
