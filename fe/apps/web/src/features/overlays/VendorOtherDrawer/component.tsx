import { Drawer } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import type { VendorId } from "@/modules/config"

/** What the drawer holds. */
export interface VendorOtherDrawerView {
    readonly vendor: VendorId
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
}

/** What the drawer reports. */
export interface VendorOtherDrawerActions {
    readonly close: () => void
}

/** Props for {@link VendorOtherDrawerBase}. */
export type VendorOtherDrawerBaseProps = {
    readonly props: VendorOtherDrawerView
    readonly on: VendorOtherDrawerActions
}

/** The form of everything a vendor can do, over the phone that shows what came of it. */
export const VendorOtherDrawerBase = ({ props, on }: VendorOtherDrawerBaseProps): ReactElement => (
    <Drawer
        title={props.title}
        closeLabel={props.closeLabel}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) on.close()
        }}
    >
        <VendorActForm vendor={props.vendor} />
    </Drawer>
)
