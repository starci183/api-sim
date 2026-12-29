import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Overview } from "@/components/blocks/Overview"

/** What the page's head says. */
export interface OverviewPageView {
    readonly title: string
}

/** Props for {@link OverviewPageBase}. */
export type OverviewPageBaseProps = { readonly props: OverviewPageView }

/** The overview under its title. */
export const OverviewPageBase = ({ props }: OverviewPageBaseProps): ReactElement => (
    <Page header={{ title: props.title, breadcrumbs: "root" }}>
        <Overview />
    </Page>
)
