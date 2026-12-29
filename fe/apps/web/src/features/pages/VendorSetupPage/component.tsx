import type { ReactElement } from "react"
import { VendorAccountCard } from "@/components/blocks/VendorAccountCard"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorSettings } from "@/components/frames/VendorSettings"
import type { VendorId } from "@/modules/config"
import type { VendorHeader } from "@/modules/types"

/** The head of the page of one vendor. */
export type SetupHeader = VendorHeader & Readonly<Record<"vendor", VendorId>>

/** Props for {@link VendorSetupPageBase}. */
export type VendorSetupPageBaseProps = { readonly props: SetupHeader }

/** The sample phone beside the settings of each; it reads the shop on screen itself. */
const PHONES: Readonly<Partial<Record<VendorId, ReactElement>>> = {
    zalo: <ZaloPhone opensAtTop />,
    meta: <MessengerPhone opensAtTop />,
    telegram: <TelegramPhone />,
}

/** What a vendor is set to; beside it its phone, or the small card of a vendor that declares an account. */
export const VendorSetupPageBase = ({ props }: VendorSetupPageBaseProps): ReactElement => {
    const phone = PHONES[props.vendor]
    return (
        <VendorBench header={props}>
            <VendorSettings
                setup={<VendorSettingsForm vendor={props.vendor} />}
                scenario={<VendorScenario vendor={props.vendor} />}
                controls={<VendorControls vendor={props.vendor} />}
                previewTitle={phone === undefined ? "" : props.previewTitle}
                preview={
                    phone === undefined ? (
                        <VendorAccountCard vendor={props.vendor} />
                    ) : (
                        <PhoneStage fit="width">{phone}</PhoneStage>
                    )
                }
            />
        </VendorBench>
    )
}
