import type { ControlViewService } from "@modules/platform/simulation"

type LogQuery = Parameters<ControlViewService["lines"]>[0]
/** What the operation takes. */
export interface ReadLogRequest {
    /** Which vendor and kind of line, from which sequence, and how many. */
    readonly filter: LogQuery
}
