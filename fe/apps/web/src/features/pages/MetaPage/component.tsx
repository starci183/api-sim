import { EmptyNotice, Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SimulationLog } from "@/components/blocks/SimulationLog"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/workspace"

/** Props for {@link MetaPageBase}. */
export type MetaPageBaseProps = { readonly props: VendorHeader }

/** The Meta page. A window screen goes here, chosen by the tab. */
export const MetaPageBase = ({ props }: MetaPageBaseProps): ReactElement => (
    <Page
        header={{
            title: props.title,
            breadcrumbs: "root",
            tabs: { label: props.tabsLabel, items: [...props.tabs], selectedKey: props.selectedTab },
        }}
    >
        <VendorWorkspace
            notice={<WebhookNotice vendor="meta" />}
            window={
                props.selectedTab === "settings" ? (
                    <VendorSettingsForm vendor="meta" />
                ) : (
                    <EmptyNotice message={props.emptyScreen} />
                )
            }
            controls={<VendorControls vendor="meta" />}
            log={<SimulationLog vendor="meta" />}
        />
    </Page>
)
