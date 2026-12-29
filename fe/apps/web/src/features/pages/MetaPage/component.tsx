import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link MetaPageBase}. */
export type MetaPageBaseProps = { readonly props: VendorHeader }

/** The settings of Meta; its previews are pages of their own. */
export const MetaPageBase = ({ props }: MetaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettingsForm vendor="meta" />
    </VendorBench>
)
