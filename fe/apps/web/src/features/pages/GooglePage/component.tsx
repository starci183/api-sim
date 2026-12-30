import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link GooglePageBase}. */
export type GooglePageBaseProps = { readonly props: VendorHeader }

/** The Google page: one thing to do beside what the app received, or the settings. */
export const GooglePageBase = ({ props }: GooglePageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="google" />}
                scenario={<VendorScenario vendor="google" />}
                controls={<VendorControls vendor="google" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="google" />}
                notice={<WebhookNotice vendor="google" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="google" />}
                received={<VendorReceived vendor="google" />}
                controls={<VendorControls vendor="google" />}
            />
        )}
    </VendorBench>
)
