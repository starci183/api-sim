import type { ReactElement } from "react"
import { VendorBench } from "@/components/blocks/VendorBench"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorSettings } from "@/components/frames/VendorSettings"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link DynamicsPageBase}. */
export type DynamicsPageBaseProps = { readonly props: VendorHeader }

/** The settings of Dynamics 365; its desk is the preview, a page of its own. */
export const DynamicsPageBase = ({ props }: DynamicsPageBaseProps): ReactElement => (
    <VendorBench header={props}>
        <VendorSettings
            setup={<VendorSettingsForm vendor="dynamics365" />}
            scenario={<VendorScenario vendor="dynamics365" />}
            controls={<VendorControls vendor="dynamics365" />}
        />
    </VendorBench>
)
