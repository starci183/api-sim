import type { SimulationRetrySpeed, ControlViewService } from "@modules/platform/simulation"

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>
/** What the operation takes. */
export interface SetRetrySpeedRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** `real` for the vendor's own waits, `fast` for sixty times shorter. */
    readonly speed: SimulationRetrySpeed
    /** Which shop, the first when none is named, and which of its bank accounts where the vendor keeps one connection each. */
    readonly choice: ConnectionChoice
}
