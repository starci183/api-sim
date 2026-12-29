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

/** Props for {@link MisaPageBase}. */
export type MisaPageBaseProps = { readonly props: VendorHeader }

/** The MISA AMIS page: one thing to do beside what the app received, or the settings. */
export const MisaPageBase = ({ props }: MisaPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettingsForm vendor="misa" />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="misa" />}
                notice={<WebhookNotice vendor="misa" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="misa" />}
                received={<VendorReceived vendor="misa" />}
                controls={<VendorControls vendor="misa" />}
            />
        )}
    </VendorBench>
)
