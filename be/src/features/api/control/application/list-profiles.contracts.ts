import type { ControlCaller } from "@modules/platform/simulation"

/** What the operation takes. */
export interface ListProfilesRequest {
    /** Who asks. */
    readonly caller: ControlCaller
}
