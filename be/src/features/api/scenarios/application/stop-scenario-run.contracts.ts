import type { ControlCaller } from "@modules/platform/simulation"

/** What the operation takes. */
export interface StopScenarioRunRequest {
    /** The run. */
    readonly run: string
    /** Who asks. */
    readonly caller: ControlCaller
}
