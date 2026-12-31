import { Page, Pane, PaneGrid, PaneSection } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What a state of a whole page hands the white pane. */
type StatePaneProps = {
    /** The accessible name of the pane. */
    readonly label: string
    readonly children: ReactNode
}

/** One pane alone, at its full size. */
const PANES = {
    areas: { base: ["main"], wide: ["main"] },
    columns: { base: ["fill"], wide: ["fill"] },
    rows: { base: ["fill"], wide: ["fill"] },
} as const

/** A page of the tool that has nothing to work on: the white pane keeps its size, what it says stands in the middle. */
export const StatePane = (props: StatePaneProps): ReactElement => (
    <Page chrome="panes">
        <PaneGrid label={props.label} {...PANES}>
            <Pane area="main" content="full" label={props.label}>
                <PaneSection scroll={{ label: props.label, align: "center" }}>{props.children}</PaneSection>
            </Pane>
        </PaneGrid>
    </Page>
)
