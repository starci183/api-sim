import { Drawer, Section, Stack, type ListRowData } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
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

/** The vendors that stand under one heading. */
interface VendorLines {
    readonly id: string
    readonly label: string
    readonly vendors: ReadonlyArray<VendorLine>
}

/** What the sheet says. */
export interface SiteVendorsDrawerView {
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
    readonly groups: ReadonlyArray<VendorLines>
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

const rowOf = (vendor: VendorLine, onFollow: () => void): ListRowData => ({
    id: vendor.id,
    title: vendor.name,
    description: vendor.webhook,
    href: vendor.href,
    onFollow,
    leading: { icon: vendorLogoSources[vendor.id] },
    ...(vendor.mode === "" ? {} : { badges: [{ label: vendor.mode, tone: "warning" }] as const }),
})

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
        <Stack gap="section">
            {props.groups.map((group) => (
                <Section
                    key={group.id}
                    kind="list"
                    sublabel={group.label}
                    items={group.vendors.map((vendor) => rowOf(vendor, on.close))}
                    empty={null}
                />
            ))}
        </Stack>
    </Drawer>
)

/** The vendors in a sheet from the foot of the phone, group by group: which one has no webhook yet, and which one is set to fail. */
export const SiteVendorsDrawerBase = (props: SiteVendorsDrawerBaseProps): ReactElement => (
    <SiteVendorsDrawerFace {...props} />
)
