import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorHooks } from "@/components/blocks/VendorHooks"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { NamedCall, VendorHeader } from "@/modules/types"

/** What the page draws. */
export interface KiotVietPageView {
    readonly header: VendorHeader
    readonly calls: ReadonlyArray<NamedCall>
}

/** Props for {@link KiotVietPageBase}. */
export type KiotVietPageBaseProps = { readonly props: KiotVietPageView }

/** The KiotViet page: one thing to do beside what the app sent and received, or the settings. */
export const KiotVietPageBase = ({ props }: KiotVietPageBaseProps): ReactElement => (
    <VendorBench header={props.header}>
        {props.header.isSettings ? (
            <VendorSettings
                setup={
                    <Stack gap="section">
                        <VendorSettingsForm vendor="kiotviet" />
                        {/* the addresses the app registered by call */}
                        <VendorHooks vendor="kiotviet" />
                    </Stack>
                }
                scenario={<VendorScenario vendor="kiotviet" />}
                controls={<VendorControls vendor="kiotviet" />}
            />
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="kiotviet" />}
                // no address to be missing: the app registers its addresses by call
                notice={null}
                // what it does to the app under test
                scenario={<VendorScenario vendor="kiotviet" />}
                received={<PreviewTraffic vendor="kiotviet" calls={props.calls} />}
                controls={<VendorControls vendor="kiotviet" />}
            />
        )}
    </VendorBench>
)
