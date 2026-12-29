import type { ReactElement } from "react"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorHooks } from "@/components/blocks/VendorHooks"
import { VendorReceived } from "@/components/blocks/VendorReceived"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link KiotVietPageBase}. */
export type KiotVietPageBaseProps = { readonly props: VendorHeader }

/** The KiotViet page: one thing to do beside what the app received, or the settings. */
export const KiotVietPageBase = ({ props }: KiotVietPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        {props.isSettings ? (
            <>
                <VendorSettingsForm vendor="kiotviet" />
                {/* the addresses the app registered by call */}
                <VendorHooks vendor="kiotviet" />
            </>
        ) : (
            <VendorWorkspace
                // what one does, as an invented person
                act={<VendorActForm vendor="kiotviet" />}
                // no address to be missing: the app registers its addresses by call
                notice={null}
                // what it does to the app under test
                scenario={<VendorScenario vendor="kiotviet" />}
                received={<VendorReceived vendor="kiotviet" />}
                controls={<VendorControls vendor="kiotviet" />}
            />
        )}
    </VendorBench>
)
