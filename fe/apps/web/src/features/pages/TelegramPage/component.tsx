import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import { VendorSettings } from "@/components/frames/VendorSettings"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link TelegramPageBase}. */
export type TelegramPageBaseProps = { readonly props: VendorHeader }

/** The Telegram page: one thing to do beside what the app received, or the settings. */
export const TelegramPageBase = ({ props }: TelegramPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="telegram" />}
                scenario={<VendorScenario vendor="telegram" />}
                controls={<VendorControls vendor="telegram" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="telegram" />}
                notice={<WebhookNotice vendor="telegram" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="telegram" />}
                received={<VendorReceived vendor="telegram" />}
                controls={<VendorControls vendor="telegram" />}
            />
        )}
    </VendorBench>
)
