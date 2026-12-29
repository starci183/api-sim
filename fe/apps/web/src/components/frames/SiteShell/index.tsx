import { WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What the app chrome hands the shell. */
type SiteShellProps = {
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
 * The frame of the tool's pages: the bar over the side bar and the routed body, with the bottom bar on a phone. The bar says that
 * these are not the vendors' pages; the viewport is fixed, so those words stay in view however far the page is scrolled.
 */
export const SiteShell = (props: SiteShellProps): ReactElement => (
    <WorkspaceShell
        viewport="fixed"
        primaryLabel={props.mainLabel}
        headerLandmark="slot"
        header={props.bar}
        navigation={props.navigation}
        navigationLabel={props.navigationLabel}
        navigationVisibility="wide"
        compactNavigation={props.bottomBar}
        compactNavigationLabel={props.navigationLabel}
        primary={props.children}
    />
)
