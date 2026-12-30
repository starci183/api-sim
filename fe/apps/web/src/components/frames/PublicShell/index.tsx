import { WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What the public page hands its frame. */
type PublicShellProps = {
    /** The name of the page's main region. */
    readonly mainLabel: string
    readonly header: ReactNode
    readonly children: ReactNode
}

/**
 * The header over the page, at least one screen tall. The header stands above the shell and not in its slot, which would set the opening of the page one
 * more step lower.
 */
export const PublicShell = (props: PublicShellProps): ReactElement => (
    <>
        {props.header}
        <WorkspaceShell viewport="flow" primaryLabel={props.mainLabel} primary={props.children} />
    </>
)
