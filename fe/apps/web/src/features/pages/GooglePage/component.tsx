import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link GooglePageBase}. */
export type GooglePageBaseProps = { readonly props: VendorHeader }

/** The settings of Google; its preview is a page of its own. */
export const GooglePageBase = ({ props }: GooglePageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettingsForm vendor="google" />
    </VendorBench>
)
