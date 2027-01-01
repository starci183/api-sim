import type { SimulationVendor } from "@modules/platform/simulation-vendor"

/** The account ids of the operators, or `everyone` for an installation whose shops everybody shares. */
export type SimulationOperators = ReadonlyArray<string> | "everyone"

/** Everything the engine is told at boot. */
export interface SimulationOptions {
    /** The vendors this process serves. */
    readonly vendors: ReadonlyArray<SimulationVendor>
    /** The address every port binds. */
    readonly listen: string
    /** The host name written into origins and accepted as `Host`. */
    readonly publicHost: string
    /**
     * The public domain the vendors stand under, each at `https://<vendor>.<domain>` behind an ingress; absent on a
     * developer's machine. With it a webhook goes to listed hosts only, never to this machine by default.
     */
    readonly vendorDomain?: string
    /** Host names the control API answers to besides this machine's and `publicHost`. */
    readonly controlHosts?: ReadonlyArray<string>
    /** The port of the vendor at offset 0; 0 gives every vendor a free port. */
    readonly vendorBasePort: number
    /** Where the state is saved; null keeps it in memory. */
    readonly dataDir: string | null
    /** The origin of the screens. */
    readonly uiOrigin: string
    /** Extra hosts a webhook may go to. */
    readonly webhookHosts: ReadonlyArray<string>
    /** Who may change what everybody has; none named leaves that to nobody. */
    readonly operators: SimulationOperators
    /** The version the health call answers. */
    readonly version: string
    /** How long mode `slow` waits. */
    readonly slowDelayMs: number
    /** How long a change waits before it is written. */
    readonly saveDelayMs: number
}
