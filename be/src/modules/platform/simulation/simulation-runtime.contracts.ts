import type {
    SimulationAppSettings,
    SimulationDelivery,
    SimulationEvent,
    SimulationModeSetting,
    SimulationProfile,
    SimulationRetrySpeed,
} from "./simulation.contracts"

/** A delivery as the engine keeps it: what the screens see, plus the bytes and the event a later try needs. */
export interface StoredDelivery extends Omit<SimulationDelivery, "retriesLeft"> {
    /** Where the delivery stands; the sender changes it between tries. */
    state: SimulationDelivery["state"]
    /** The tries so far; the sender replaces the list after each one. */
    attempts: SimulationDelivery["attempts"]
    /** The simulated ISO instant of the next retry, or null. */
    nextAttemptAt: string | null
    /** The serialised body, base64. */
    readonly body: string
    /** The event as the vendor emitted it. */
    readonly event: SimulationEvent
    /** How many retries have been scheduled. */
    retries: number
}

/** Everything the engine keeps about one vendor. */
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

/** The saved file. */
export interface StoreDocument {
    /** The format of the saved file; another one is not read. */
    readonly version: 1
    /** The made-up people, at least one. */
    profiles: Array<SimulationProfile>
    /** The record of each vendor by its id. */
    vendors: Record<string, VendorRecord>
}

/** One vendor in the list of the control API. */
export interface VendorSummary {
    /** The vendor id. */
    readonly id: string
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
