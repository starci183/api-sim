import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorHooks } from "@/components/blocks/VendorHooks"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VENDORS, type VendorId } from "@/modules/config"
import type { VendorHeader } from "@/modules/types"

/** The head of the page, of one of those vendors. */
export type SetupHeader = VendorHeader & Readonly<Record<"vendor", VendorId>>

/** Props for {@link VendorSetupPageBase}. */
export type VendorSetupPageBaseProps = { readonly props: SetupHeader }

/** The sample phone beside the settings of each; it reads the shop on screen itself. */
const PHONES: Readonly<Partial<Record<VendorId, ReactElement>>> = {
    zalo: <ZaloPhone opensAtTop />,
    meta: <MessengerPhone opensAtTop />,
    telegram: <TelegramPhone />,
}

/** What a vendor with a preview of its own is set to. */
export const VendorSetupPageBase = ({ props }: VendorSetupPageBaseProps): ReactElement => {
    const phone = PHONES[props.vendor]
    return (
        <VendorBench header={props}>
            <VendorSettings
                setup={
                    <Stack gap="section">
                        <VendorSettingsForm vendor={props.vendor} hasPhone={phone !== undefined} />
                        {/* the addresses the app registered by call */}
                        {VENDORS[props.vendor].registersWebhooksByCall ? <VendorHooks vendor={props.vendor} /> : null}
                    </Stack>
                }
                scenario={<VendorScenario vendor={props.vendor} />}
                controls={<VendorControls vendor={props.vendor} />}
                previewTitle={props.previewTitle}
                preview={phone === undefined ? undefined : <PhoneStage fit="width">{phone}</PhoneStage>}
            />
        </VendorBench>
    )
}
