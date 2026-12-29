import { Page, Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorAddress, type VendorAddressWords } from "@/components/composites/VendorAddress"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { DataSlot, SlotLabels, VendorHeader } from "@/modules/types"

/** The head of the page. */
interface VendorHeadView {
    readonly header: VendorHeader
    readonly address: VendorAddressWords
    /** The address the vendor answers on; the public one gives the field its width while the own one is read. */
    readonly origin: string
    readonly isAddressRead: boolean
    /** A vendor that cannot be read has neither an address nor tabs. */
    readonly isBare: boolean
    readonly isPhone: boolean
}

/** What the page of a vendor draws around its parts. */
export interface VendorBenchView {
    readonly head: VendorHeadView
    /** Whether the simulator answers for this vendor. */
    readonly answer: DataSlot<string>
    readonly labels: SlotLabels
    /** What to check when it does not. */
    readonly errorHint: string
}

/** What the page reports. */
export interface VendorBenchActions {
    readonly retry: () => void
}

/** Props for {@link VendorBenchBase}. */
export type VendorBenchBaseProps = {
    readonly props: VendorBenchView
    readonly on: VendorBenchActions
    readonly children: ReactNode
}

/** The name beside the logo, then the address and the two tabs. */
const headOf = ({ header, address, origin, isAddressRead, isBare, isPhone }: VendorHeadView) => {
    const named = {
        title: (
            <Text as="span" role="title.page" startContent={<VendorLogo vendor={header.vendor} size={20} />}>
                {header.title}
            </Text>
        ),
        breadcrumbs: "root" as const,
    }
    if (isBare) return named
    return {
        ...named,
        meta: <VendorAddress words={address} address={origin} isLoading={!isAddressRead} isPhone={isPhone} />,
        tabs: {
            label: header.tabsLabel,
            items: header.tabs,
            selectedKey: header.tabs[header.isSettings ? 1 : 0]?.id ?? null,
        },
    }
}

/** The page of one vendor: its name, the address an app calls and its two tabs. When it cannot be read, only that is said. */
export const VendorBenchBase = (props: VendorBenchBaseProps): ReactElement => (
    <Page header={headOf(props.props.head)}>
        <SlotView
            slot={props.props.answer}
            placeholder=""
            labels={props.props.labels}
            onRetry={props.on.retry}
            failedPage={{ reason: "offline", description: props.props.errorHint }}
            render={() => null}
        />
        {props.children}
    </Page>
)
