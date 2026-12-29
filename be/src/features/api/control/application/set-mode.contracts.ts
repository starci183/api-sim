import type { ControlSetupService } from "@modules/platform/simulation"

type ModeChange = Parameters<ControlSetupService["mode"]>[1]
/** What the operation takes. */
export interface SetModeRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The mode, with its number of uses and error kind. */
    readonly change: ModeChange
}
