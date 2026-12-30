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

/** Props for {@link SepayPageBase}. */
export type SepayPageBaseProps = { readonly props: VendorHeader }

/** The SePay page: one thing to do beside what the app received, or the settings. */
export const SepayPageBase = ({ props }: SepayPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="sepay" />}
                scenario={<VendorScenario vendor="sepay" />}
                controls={<VendorControls vendor="sepay" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="sepay" />}
                notice={<WebhookNotice vendor="sepay" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="sepay" />}
                received={<VendorReceived vendor="sepay" />}
                controls={<VendorControls vendor="sepay" />}
            />
        )}
    </VendorBench>
)
