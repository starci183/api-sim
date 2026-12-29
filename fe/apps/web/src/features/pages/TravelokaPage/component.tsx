import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link TravelokaPageBase}. */
export type TravelokaPageBaseProps = { readonly props: VendorHeader }

/** The Traveloka page: one thing to do beside what the app received, or the settings. */
export const TravelokaPageBase = ({ props }: TravelokaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="traveloka" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="traveloka" />}
                notice={<WebhookNotice vendor="traveloka" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="traveloka" />}
                received={<VendorReceived vendor="traveloka" />}
                controls={<VendorControls vendor="traveloka" />}
            />
        )}
    </VendorBench>
)
