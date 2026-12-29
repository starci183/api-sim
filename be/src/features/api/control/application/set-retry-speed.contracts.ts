import type { SimulationRetrySpeed } from "@modules/platform/simulation"
/** What the operation takes. */
export interface SetRetrySpeedRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** `real` for the vendor's own waits, `fast` for sixty times shorter. */
    readonly speed: SimulationRetrySpeed
}
