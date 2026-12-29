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

/** Props for {@link SapoPageBase}. */
export type SapoPageBaseProps = { readonly props: VendorHeader }

/** The Sapo page: one thing to do beside what the app received, or the settings. */
export const SapoPageBase = ({ props }: SapoPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="sapo" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="sapo" />}
                notice={<WebhookNotice vendor="sapo" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="sapo" />}
                received={<VendorReceived vendor="sapo" />}
                controls={<VendorControls vendor="sapo" />}
            />
        )}
    </VendorBench>
)
