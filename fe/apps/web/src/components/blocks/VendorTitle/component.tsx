import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorHead } from "@/components/composites/VendorHead"
import type { DataSlot, SlotLabels, VendorHeader } from "@/modules/types"

/** The head of one vendor's page and whether it can be read. */
export interface VendorTitleView {
    readonly header: VendorHeader
    /** Whether the vendor reaches the app, in words; an empty string until it is read. */
    readonly state: string
    /** Whether the simulator answers for this vendor. */
    readonly answer: DataSlot<string>
    /** A vendor that cannot be read has no tabs. */
    readonly isBare: boolean
    readonly labels: SlotLabels
    /** What to check when it does not. */
    readonly errorHint: string
    readonly isPhone: boolean
}

/** What the head reports. */
export interface VendorTitleActions {
    readonly retry: () => void
}

/** Props for {@link VendorTitleBase}. */
export type VendorTitleBaseProps = {
    readonly props: VendorTitleView
    readonly on: VendorTitleActions
}

/** The two tabs, the settings open; a vendor that cannot be read has none. */
const tabsOf = ({ header, isBare }: VendorTitleView) =>
    isBare
        ? {}
        : { tabs: { label: header.tabsLabel, items: header.tabs, selectedKey: header.tabs[1]?.id ?? null } }

const VendorTitleFace = ({ props, on }: VendorTitleBaseProps): ReactElement => (
    <>
        <VendorHead
            vendor={props.header.vendor}
            title={props.header.title}
            state={props.state}
            isPhone={props.isPhone}
            {...tabsOf(props)}
        />
        <SlotView
            slot={props.answer}
            placeholder=""
            labels={props.labels}
            onRetry={on.retry}
            failedPage={{ reason: "offline", description: props.errorHint }}
            render={() => null}
        />
    </>
)

/** A vendor's name, how it stands and its two tabs. When it cannot be read, only that is said. */
export const VendorTitleBase = (props: VendorTitleBaseProps): ReactElement => <VendorTitleFace {...props} />
