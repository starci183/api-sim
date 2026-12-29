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

/** Props for {@link BookingPageBase}. */
export type BookingPageBaseProps = { readonly props: VendorHeader }

/** The Booking.com page: one thing to do beside what the app received, or the settings. */
export const BookingPageBase = ({ props }: BookingPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="booking" />}
                scenario={<VendorScenario vendor="booking" />}
                controls={<VendorControls vendor="booking" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="booking" />}
                notice={<WebhookNotice vendor="booking" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="booking" />}
                received={<VendorReceived vendor="booking" />}
                controls={<VendorControls vendor="booking" />}
            />
        )}
    </VendorBench>
)
