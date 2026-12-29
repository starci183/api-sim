import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaDesk } from "@/components/blocks/AgodaDesk"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { NamedCall, VendorHeader } from "@/modules/types"

/** What the page draws. */
export interface AgodaPageView {
    readonly header: VendorHeader
    readonly calls: ReadonlyArray<NamedCall>
}

/** Props for {@link AgodaPageBase}. */
export type AgodaPageBaseProps = { readonly props: AgodaPageView }

/** The Agoda page: the desk of bookings and what the app sent and received beside one thing to do, or the settings. */
export const AgodaPageBase = ({ props }: AgodaPageBaseProps): ReactElement => (
    <VendorBench header={props.header}>
        {props.header.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="agoda" />}
                scenario={<VendorScenario vendor="agoda" />}
                controls={<VendorControls vendor="agoda" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="agoda" />}
                notice={<WebhookNotice vendor="agoda" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="agoda" />}
                received={
                    <Stack gap="section">
                        <AgodaDesk />
                        <PreviewTraffic vendor="agoda" calls={props.calls} />
                    </Stack>
                }
                controls={<VendorControls vendor="agoda" />}
            />
        )}
    </VendorBench>
)
