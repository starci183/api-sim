import type { ControlCaller } from "@modules/platform/simulation"

/** What the operation takes. */
export interface DeleteProfileRequest {
    /** The profile to remove. */
    readonly id: string
    /** Who asks. */
    readonly caller: ControlCaller
}
