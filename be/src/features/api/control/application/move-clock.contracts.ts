import type { ControlSetupService } from "@modules/platform/simulation"

type ClockMove = Parameters<ControlSetupService["move"]>[0]
/** What the operation takes. */
export interface MoveClockRequest {
    /** Either a distance forward in milliseconds or a return to the real time. */
    readonly move: ClockMove
}
