import type { ControlViewService } from "@modules/platform/simulation"

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>
/** What the operation takes. */
export interface SetAppRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The new webhook address and setting values, unchecked here; the service checks them. */
    readonly change: unknown
    /** Which shop, the first when none is named, and which of its bank accounts where the vendor keeps one connection each. */
    readonly choice: ConnectionChoice
}
