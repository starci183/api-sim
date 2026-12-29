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

/** Props for {@link TripPageBase}. */
export type TripPageBaseProps = { readonly props: VendorHeader }

/** The Trip.com page: one thing to do beside what the app received, or the settings. */
export const TripPageBase = ({ props }: TripPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="trip" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="trip" />}
                notice={<WebhookNotice vendor="trip" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="trip" />}
                received={<VendorReceived vendor="trip" />}
                controls={<VendorControls vendor="trip" />}
            />
        )}
    </VendorBench>
)
