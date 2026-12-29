import { EmptyNotice, Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SimulationLog } from "@/components/blocks/SimulationLog"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { VendorWorkspace } from "@/components/frames/VendorWorkspace"
import type { VendorHeader } from "@/modules/workspace"

/** Props for {@link SepayPageBase}. */
export type SepayPageBaseProps = { readonly props: VendorHeader }

/** The SePay page. A window screen goes here, chosen by the tab. */
export const SepayPageBase = ({ props }: SepayPageBaseProps): ReactElement => (
    <Page
        header={{
            title: props.title,
            breadcrumbs: "root",
            tabs: { label: props.tabsLabel, items: [...props.tabs], selectedKey: props.selectedTab },
        }}
    >
        <VendorWorkspace
            notice={<WebhookNotice vendor="sepay" />}
            window={
                props.selectedTab === "webhook" ? (
                    <VendorSettingsForm vendor="sepay" />
                ) : (
                    <EmptyNotice message={props.emptyScreen} />
                )
            }
            controls={<VendorControls vendor="sepay" />}
            log={<SimulationLog vendor="sepay" />}
        />
    </Page>
)
