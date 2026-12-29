import type { ReactElement } from "react"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorSettings } from "@/components/frames/VendorSettings"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link TelegramPageBase}. */
export type TelegramPageBaseProps = { readonly props: VendorHeader }

/** The chat with the shop's bot, with invented talk in it. */
const SAMPLE = (
    <PhoneStage fit="width">
        <TelegramPhone />
    </PhoneStage>
)

/** The settings of Telegram; its preview is a page of its own. */
export const TelegramPageBase = ({ props }: TelegramPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettings
            previewTitle={props.previewTitle}
            preview={SAMPLE}
            controls={<VendorControls vendor="telegram" />}
            scenario={<VendorScenario vendor="telegram" />}
            setup={<VendorSettingsForm vendor="telegram" />}
        />
    </VendorBench>
)
