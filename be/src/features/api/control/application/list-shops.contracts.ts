import type { ControlCaller } from "@modules/platform/simulation"

/** What the operation takes. */
export interface ListShopsRequest {
    /** Only this shop; every one of the caller when absent. */
    readonly only?: string | undefined
    /** Who asks. */
    readonly caller: ControlCaller
}
