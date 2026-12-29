import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link ZaloPageBase}. */
export type ZaloPageBaseProps = { readonly props: VendorHeader }

/** The settings of Zalo; its preview is a page of its own. */
export const ZaloPageBase = ({ props }: ZaloPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettingsForm vendor="zalo" />
    </VendorBench>
)
