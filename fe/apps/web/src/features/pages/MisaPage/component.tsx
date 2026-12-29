import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaDesk } from "@/components/blocks/MisaDesk"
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
export interface MisaPageView {
    readonly header: VendorHeader
    readonly calls: ReadonlyArray<NamedCall>
}

/** Props for {@link MisaPageBase}. */
export type MisaPageBaseProps = { readonly props: MisaPageView }

/** The MISA AMIS page: the desk of vouchers and what the app sent and received beside one thing to do, or the settings. */
export const MisaPageBase = ({ props }: MisaPageBaseProps): ReactElement => (
    <VendorBench header={props.header}>
        {props.header.isSettings ? (
            <VendorSettings
                setup={<VendorSettingsForm vendor="misa" />}
                scenario={<VendorScenario vendor="misa" />}
                controls={<VendorControls vendor="misa" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="misa" />}
                notice={<WebhookNotice vendor="misa" />}
                // what it does to the app under test
                scenario={<VendorScenario vendor="misa" />}
                received={
                    <Stack gap="section">
                        <MisaDesk />
                        <PreviewTraffic vendor="misa" calls={props.calls} />
                    </Stack>
                }
                controls={<VendorControls vendor="misa" />}
            />
        )}
    </VendorBench>
)
