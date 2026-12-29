import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { VendorSetup } from "@/components/blocks/VendorSetup"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link ZaloPageBase}. */
export type ZaloPageBaseProps = { readonly props: VendorHeader }

/** The Zalo page: one thing to do beside what the app received, or the settings. */
export const ZaloPageBase = ({ props }: ZaloPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <VendorSettings
                setup={<VendorSetup vendor="zalo" />}
                scenario={<VendorScenario vendor="zalo" />}
                controls={<VendorControls vendor="zalo" />}
                preview={<ZaloPhone isCurrentShop />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="zalo" />}
                notice={<WebhookNotice vendor="zalo" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="zalo" />}
                received={<VendorReceived vendor="zalo" />}
                controls={<VendorControls vendor="zalo" />}
            />
        )}
    </VendorBench>
)
