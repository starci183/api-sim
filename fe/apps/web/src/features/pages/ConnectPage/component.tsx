import { Page, Pane, PaneGrid } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { McpConnect } from "@/components/blocks/McpConnect"

/** What the page is named. */
export interface ConnectPageView {
    readonly title: string
}

/** Props for {@link ConnectPageBase}. */
export type ConnectPageBaseProps = { readonly props: ConnectPageView }

/** The keys and the setup of the assistant: the block draws its panes and the one heading of the page. */
export const ConnectPageBase = ({ props }: ConnectPageBaseProps): ReactElement => (
    <Page chrome="panes">
        <PaneGrid label={props.title} areas={["main"]}>
            <Pane area="main" inset="flush">
                <McpConnect />
            </Pane>
        </PaneGrid>
    </Page>
)
