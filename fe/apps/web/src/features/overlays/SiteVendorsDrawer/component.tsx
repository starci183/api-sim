import { Badge, Cluster, Drawer, ListBox } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon } from "@/components/leaves/Icon"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** One vendor of the sheet. */
interface VendorLine {
    readonly id: VendorId
    readonly name: string
    readonly href: string
    /** Whether its webhook is filled in, in words; an empty string while it is not read. */
    readonly webhook: string
    /** The name of the trouble mode that is on; an empty string in the ordinary one. */
    readonly mode: string
}

/** What the sheet says. */
export interface SiteVendorsDrawerView {
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
    readonly vendors: ReadonlyArray<VendorLine>
}

/** What the sheet reports. */
export interface SiteVendorsDrawerActions {
    readonly close: () => void
}

/** Props for {@link SiteVendorsDrawerBase}. */
export type SiteVendorsDrawerBaseProps = {
    readonly props: SiteVendorsDrawerView
    readonly on: SiteVendorsDrawerActions
}

const SiteVendorsDrawerFace = ({ props, on }: SiteVendorsDrawerBaseProps): ReactElement => (
    <Drawer
        placement="bottom"
        title={props.title}
        closeLabel={props.closeLabel}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) on.close()
        }}
    >
        <ListBox
            label={props.title}
            selectionMode="none"
            size="sm"
            items={props.vendors.map((vendor) => ({
                id: vendor.id,
                label: vendor.name,
                href: vendor.href,
                leading: <VendorLogo vendor={vendor.id} />,
                description: vendor.webhook,
                trailing: (
                    <Cluster gap="inline">
                        {vendor.mode === "" ? null : <Badge tone="warning">{vendor.mode}</Badge>}
                        <Icon name="open" />
                    </Cluster>
                ),
            }))}
            onAction={on.close}
        />
    </Drawer>
)

/** The five vendors in a sheet from the foot of the phone: which one has no webhook yet, and which one is set to fail. */
export const SiteVendorsDrawerBase = (props: SiteVendorsDrawerBaseProps): ReactElement => (
    <SiteVendorsDrawerFace {...props} />
)
