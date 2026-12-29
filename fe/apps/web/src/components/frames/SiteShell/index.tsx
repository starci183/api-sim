import { WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SimulationStrip } from "@/components/composites/SimulationStrip"

/** What the app chrome hands the shell. */
type SiteShellProps = {
    /** The sentence of the strip that says these are not the vendors' pages. */
    readonly warning: string
    /** The name of the page's main region. */
    readonly mainLabel: string
    /** The name of the two bars that lead through the tool: the side bar, and the bottom bar of a phone. */
    readonly navigationLabel: string
    readonly bar: ReactElement
    readonly navigation: ReactElement
    readonly bottomBar: ReactElement
    readonly children: ReactNode
}

/**
 * The frame of the tool's pages: the warning strip that cannot be closed and the bar over the side bar and the routed
 * body, with the bottom bar on a phone. The viewport is fixed, so the strip stays in view however far the page is scrolled.
 */
export const SiteShell = (props: SiteShellProps): ReactElement => (
    <WorkspaceShell
        viewport="fixed"
        primaryLabel={props.mainLabel}
        headerLandmark="slot"
        header={
            <>
                <SimulationStrip warning={props.warning} />
                {props.bar}
            </>
        }
        navigation={props.navigation}
        navigationLabel={props.navigationLabel}
        navigationVisibility="wide"
        compactNavigation={props.bottomBar}
        compactNavigationLabel={props.navigationLabel}
        primary={props.children}
    />
)
