import { Alert, Stack, WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What the app chrome hands the shell. */
type SiteShellProps = {
    /** The sentence of the strip that says these are not the vendors' pages. */
    readonly warning: string
    /** The name of the page's main region. */
    readonly mainLabel: string
    /** The bar with the places and the reader. */
    readonly bar: ReactNode
    readonly children: ReactNode
}

/**
 * The frame of every page: the warning strip that cannot be closed, the bar and the routed body. The viewport is fixed,
 * so the strip stays in view however far the page is scrolled.
 */
export const SiteShell = (props: SiteShellProps): ReactElement => (
    <WorkspaceShell
        viewport="fixed"
        primaryLabel={props.mainLabel}
        headerLandmark="slot"
        header={
            <Stack gap="identity">
                <Alert kind="callout" tone="cautionary" title={props.warning} />
                {props.bar}
            </Stack>
        }
        primary={props.children}
    />
)
