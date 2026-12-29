import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { PhoneStage } from "@/components/frames/PhoneStage"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link MetaPageBase}. */
export type MetaPageBaseProps = { readonly props: VendorHeader }

/** The Facebook and Instagram page: one thing to do beside what the app received, or the settings. */
export const MetaPageBase = ({ props }: MetaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                preview={
                    <PhoneStage fit="width">
                        <MessengerPhone />
                    </PhoneStage>
                }
                previewTitle={props.previewTitle}
                setup={<VendorSettingsForm vendor="meta" />}
                scenario={<VendorScenario vendor="meta" />}
                controls={<VendorControls vendor="meta" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="meta" />}
                notice={<WebhookNotice vendor="meta" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="meta" />}
                received={<VendorReceived vendor="meta" />}
                controls={<VendorControls vendor="meta" />}
            />
        )}
    </VendorBench>
)
