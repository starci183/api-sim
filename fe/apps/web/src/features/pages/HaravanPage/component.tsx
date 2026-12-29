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

/** Props for {@link HaravanPageBase}. */
export type HaravanPageBaseProps = { readonly props: VendorHeader }

/** The Haravan page: one thing to do beside what the app received, or the settings. */
export const HaravanPageBase = ({ props }: HaravanPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="haravan" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="haravan" />}
                notice={<WebhookNotice vendor="haravan" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="haravan" />}
                received={<VendorReceived vendor="haravan" />}
                controls={<VendorControls vendor="haravan" />}
            />
        )}
    </VendorBench>
)
