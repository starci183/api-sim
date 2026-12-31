import { Page, Pane, PaneGrid } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SimulationLog } from "@/components/blocks/SimulationLog"
import type { VendorCalls } from "@/modules/types"

/** What the page is named. */
export interface LogsPageView {
    readonly title: string
    /** What the calls of the app are named, at every vendor. */
    readonly calls: VendorCalls
}

/** Props for {@link LogsPageBase}. */
export type LogsPageBaseProps = { readonly props: LogsPageView }

/** The log of every vendor: the open job names the page. */
export const LogsPageBase = ({ props }: LogsPageBaseProps): ReactElement => (
    <Page chrome="panes">
        <PaneGrid label={props.title} areas={["main"]}>
            <Pane area="main" inset="flush">
                <SimulationLog calls={props.calls} />
            </Pane>
        </PaneGrid>
    </Page>
)
