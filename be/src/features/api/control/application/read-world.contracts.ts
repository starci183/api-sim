import type { ControlCaller } from "@modules/platform/simulation"

/** What the operation takes. */
export interface ReadWorldRequest {
    /** Whether webhook addresses and keys go into it. */
    readonly hasKeys?: boolean | undefined
    /** Who asks. */
    readonly caller: ControlCaller
}
