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

/** Props for {@link DynamicsPageBase}. */
export type DynamicsPageBaseProps = { readonly props: VendorHeader }

/** The Dynamics 365 page: one thing to do beside what the app received, or the settings. */
export const DynamicsPageBase = ({ props }: DynamicsPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="dynamics365" />}
                scenario={<VendorScenario vendor="dynamics365" />}
                controls={<VendorControls vendor="dynamics365" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="dynamics365" />}
                notice={<WebhookNotice vendor="dynamics365" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="dynamics365" />}
                received={<VendorReceived vendor="dynamics365" />}
                controls={<VendorControls vendor="dynamics365" />}
            />
        )}
    </VendorBench>
)
