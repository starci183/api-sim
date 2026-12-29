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

/** Props for {@link AgodaPageBase}. */
export type AgodaPageBaseProps = { readonly props: VendorHeader }

/** The Agoda page: one thing to do beside what the app received, or the settings. */
export const AgodaPageBase = ({ props }: AgodaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="agoda" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="agoda" />}
                notice={<WebhookNotice vendor="agoda" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="agoda" />}
                received={<VendorReceived vendor="agoda" />}
                controls={<VendorControls vendor="agoda" />}
            />
        )}
    </VendorBench>
)
