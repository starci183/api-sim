import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link TikTokPageBase}. */
export type TikTokPageBaseProps = { readonly props: VendorHeader }

/** The settings of TikTok; its preview is a page of its own. */
export const TikTokPageBase = ({ props }: TikTokPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettingsForm vendor="tiktok" />
    </VendorBench>
)
