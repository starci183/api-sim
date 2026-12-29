import { Page, Pane, PaneGrid, PaneSection } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SimulationLog } from "@/components/blocks/SimulationLog"

/** What the page's head says. */
export interface LogsPageView {
    readonly title: string
}

/** Props for {@link LogsPageBase}. */
export type LogsPageBaseProps = { readonly props: LogsPageView }

/** The log of every vendor under its title. */
export const LogsPageBase = ({ props }: LogsPageBaseProps): ReactElement => (
    <Page chrome="panes" headerCollapse="narrow" header={{ title: props.title, breadcrumbs: "root" }}>
        <PaneGrid label={props.title} areas={["main"]}>
            <Pane area="main" content="full" scroll label={props.title}>
                <PaneSection gap="section">
                    <SimulationLog />
                </PaneSection>
            </Pane>
        </PaneGrid>
    </Page>
)
