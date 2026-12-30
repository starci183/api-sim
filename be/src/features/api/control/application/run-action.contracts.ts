import type { ControlViewService } from "@modules/platform/simulation"

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>
/** What the operation takes. */
export interface RunActionRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The action name from the path, one of the vendor's own. */
    readonly action: string
    /** The body of the call, unchecked here; the action checks it. */
    readonly input: unknown
    /** Which shop, the first when none is named, and which of its bank accounts where the vendor keeps one connection each. */
    readonly choice: ConnectionChoice
}
