import { Stack } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The parts of a vendor's workspace, from top to bottom. */
type VendorWorkspaceProps = {
    /** What must be said before the window. */
    readonly notice: ReactNode
    /** The vendor's screens, tabbed in the address. */
    readonly window: ReactNode
    readonly controls: ReactNode
    readonly log: ReactNode
}

/** The frame every vendor page stands in: warnings above the window, the control bar and the log under it. */
export const VendorWorkspace = (props: VendorWorkspaceProps): ReactElement => (
    <Stack gap="section">
        {props.notice}
        {props.window}
        {props.controls}
        {props.log}
    </Stack>
)
