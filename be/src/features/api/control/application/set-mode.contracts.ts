import type { ControlSetupService, ControlViewService } from "@modules/platform/simulation"

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>

type ModeChange = Parameters<ControlSetupService["mode"]>[1]
/** What the operation takes. */
export interface SetModeRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The mode, with its number of uses and error kind. */
    readonly change: ModeChange
    /** Which shop, the first when none is named, and which of its bank accounts where the vendor keeps one connection each. */
    readonly choice: ConnectionChoice
}
