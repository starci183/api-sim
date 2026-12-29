import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** Whether the simulator answers for one vendor. */
export interface VendorAnswerView {
    readonly answer: DataSlot<string>
    readonly labels: SlotLabels
    /** What to check when it does not. */
    readonly errorHint: string
}

/** What it reports. */
export interface VendorAnswerActions {
    readonly retry: () => void
}

/** Props for {@link VendorAnswerBase}. */
export type VendorAnswerBaseProps = { readonly props: VendorAnswerView; readonly on: VendorAnswerActions }

/** Nothing while the simulator answers; what to check when it does not. */
export const VendorAnswerBase = (props: VendorAnswerBaseProps): ReactElement => (
    <SlotView
        slot={props.props.answer}
        placeholder=""
        labels={props.props.labels}
        onRetry={props.on.retry}
        failedPage={{ reason: "offline", description: props.props.errorHint }}
        render={() => null}
    />
)
