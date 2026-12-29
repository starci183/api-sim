import { Page, Pane, PaneGrid, PaneSection } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Overview } from "@/components/blocks/Overview"
import { OverviewSide } from "@/components/blocks/OverviewSide"

/** What the page's head says. */
export interface OverviewPageView {
    readonly title: string
    /** The name of what stands beside the overview. */
    readonly side: string
}

/** Props for {@link OverviewPageBase}. */
export type OverviewPageBaseProps = { readonly props: OverviewPageView }

/** The side stands beside the vendors where there is room, and under them where there is not. */
const PANES = {
    areas: { base: ["main", "side"], wide: ["main side"] },
    columns: { base: ["fill"], wide: ["fill", "standard"] },
    rows: { base: ["auto", "auto"], wide: ["fill"] },
} as const

/** The overview under its title, with the door to an AI beside it. */
export const OverviewPageBase = ({ props }: OverviewPageBaseProps): ReactElement => (
    <Page chrome="panes" headerCollapse="narrow" header={{ title: props.title, breadcrumbs: "root" }}>
        <PaneGrid label={props.title} {...PANES}>
            <Pane area="main" content="full" scroll label={props.title}>
                <PaneSection gap="section">
                    <Overview />
                </PaneSection>
            </Pane>
            <Pane area="side" content="full" scroll label={props.side}>
                <PaneSection gap="section">
                    <OverviewSide />
                </PaneSection>
            </Pane>
        </PaneGrid>
    </Page>
)
