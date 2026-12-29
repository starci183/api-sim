import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSetup } from "@/components/blocks/VendorSetup"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link TikTokPageBase}. */
export type TikTokPageBaseProps = { readonly props: VendorHeader }

/** The TikTok page: one thing to do beside what the app received, or the settings. */
export const TikTokPageBase = ({ props }: TikTokPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSetup vendor="tiktok" />}
                scenario={<VendorScenario vendor="tiktok" />}
                controls={<VendorControls vendor="tiktok" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="tiktok" />}
                notice={<WebhookNotice vendor="tiktok" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="tiktok" />}
                received={<VendorReceived vendor="tiktok" />}
                controls={<VendorControls vendor="tiktok" />}
            />
        )}
    </VendorBench>
)
