import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link SepayPageBase}. */
export type SepayPageBaseProps = { readonly props: VendorHeader }

/** The settings of SePay; its preview is a page of its own. */
export const SepayPageBase = ({ props }: SepayPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettingsForm vendor="sepay" />
    </VendorBench>
)
