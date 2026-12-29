import type { ReactElement } from "react"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorSettings } from "@/components/frames/VendorSettings"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link MetaPageBase}. */
export type MetaPageBaseProps = { readonly props: VendorHeader }

/** The chosen shop's Page on Messenger, beside what is set for it. */
const PHONE = (
    <PhoneStage fit="width">
        <MessengerPhone />
    </PhoneStage>
)

/** The settings of Meta; its previews are pages of their own. */
export const MetaPageBase = ({ props }: MetaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettings
            preview={PHONE}
            previewTitle={props.previewTitle}
            setup={<VendorSettingsForm vendor="meta" />}
            scenario={<VendorScenario vendor="meta" />}
            controls={<VendorControls vendor="meta" />}
        />
    </VendorBench>
)
