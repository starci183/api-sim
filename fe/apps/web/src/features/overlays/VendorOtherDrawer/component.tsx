import { Drawer, Stack, Switch } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import type { VendorId } from "@/modules/config"

/** Whether the vendor tells the app that a customer looked at the chat. */
export interface SeenChoice {
    readonly label: string
    readonly hint: string
    readonly isTold: boolean
}

/** What the drawer holds. */
export interface VendorOtherDrawerView {
    readonly vendor: VendorId
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
    /** Null at a vendor whose phone tells nothing by itself. */
    readonly seen: SeenChoice | null
}

/** What the drawer reports. */
export interface VendorOtherDrawerActions {
    readonly close: () => void
    readonly tellSeen: (isTold: boolean) => void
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
        <Stack gap="section" align="stretch">
            <VendorActForm vendor={props.vendor} />
            {props.seen === null ? null : (
                <Switch
                    label={props.seen.label}
                    description={props.seen.hint}
                    isSelected={props.seen.isTold}
                    onSelectedChange={on.tellSeen}
                />
            )}
        </Stack>
    </Drawer>
)
