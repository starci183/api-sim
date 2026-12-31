import { Page, Pane, PaneGrid, PaneSection } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorHead } from "@/components/composites/VendorHead"
import { VendorColumn } from "@/components/frames/VendorColumn"
import type { VendorId } from "@/modules/config"

/** Which vendor, and its name. */
interface KeyVendorView {
    readonly vendor: VendorId
    readonly title: string
}

/** Props for {@link KeyVendorPageBase}. */
export type KeyVendorPageBaseProps = { readonly props: KeyVendorView }

/** The name beside the logo, then the two fields of the settings, in a narrow column of the white pane. */
export const KeyVendorPageBase = ({ props }: KeyVendorPageBaseProps): ReactElement => (
    <Page chrome="panes">
        <PaneGrid label={props.title} areas={["main"]}>
            <Pane area="main" content="full" scroll label={props.title}>
                <PaneSection gap="section">
                    <VendorColumn isNarrow>
                        <VendorHead vendor={props.vendor} title={props.title} />
                        <VendorSettingsForm vendor={props.vendor} part="connect" />
                        <VendorSettingsForm vendor={props.vendor} part="more" />
                    </VendorColumn>
                </PaneSection>
            </Pane>
        </PaneGrid>
    </Page>
)
