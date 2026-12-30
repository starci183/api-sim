import type { ControlViewService } from "@modules/platform/simulation"

type ConnectionChoice = NonNullable<Parameters<ControlViewService["vendor"]>[1]>
/** What the operation takes. */
export interface ReadVendorRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** Which shop, the first when none is named, and which of its bank accounts where the vendor keeps one connection each. */
    readonly choice: ConnectionChoice
}
