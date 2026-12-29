import { Page, Pane, PaneGrid, PaneSection, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** Which vendor, and its name. */
interface KeyVendorView {
    readonly vendor: VendorId
    readonly title: string
}

/** Props for {@link KeyVendorPageBase}. */
export type KeyVendorPageBaseProps = { readonly props: KeyVendorView }

/** The name beside the logo, then the two fields of the settings. */
export const KeyVendorPageBase = ({ props }: KeyVendorPageBaseProps): ReactElement => (
    <Page
        chrome="panes"
        header={{
            title: (
                <Text as="span" role="title.page" startContent={<VendorLogo vendor={props.vendor} size={20} />}>
                    {props.title}
                </Text>
            ),
            breadcrumbs: "root",
        }}
    >
        <PaneGrid label={props.title} areas={["main"]}>
            <Pane area="main" content="full" scroll label={props.title}>
                <PaneSection gap="section">
                    <VendorSettingsForm vendor={props.vendor} />
                </PaneSection>
            </Pane>
        </PaneGrid>
    </Page>
)
