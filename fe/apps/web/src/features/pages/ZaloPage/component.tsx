import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorControls } from "@/components/blocks/VendorControls"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link ZaloPageBase}. */
export type ZaloPageBaseProps = { readonly props: VendorHeader }

/** The settings of Zalo; its preview is a page of its own. */
export const ZaloPageBase = ({ props }: ZaloPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettings
            setup={<VendorSettingsForm vendor="zalo" />}
            scenario={<VendorScenario vendor="zalo" />}
            controls={<VendorControls vendor="zalo" />}
            previewTitle={props.previewTitle}
            preview={
                <PhoneStage fit="width">
                    <ZaloPhone />
                </PhoneStage>
            }
        />
    </VendorBench>
)
