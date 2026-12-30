import { WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SimulationStrip } from "@/components/composites/SimulationStrip"

/** What a page without the tool's bars hands its frame. */
type BareShellProps = {
    /** The sentence of the strip that says this is not the vendor's page. */
    readonly warning: string
    /** The name of the page's main region. */
    readonly mainLabel: string
    /** The bar of a page that anybody may leave; absent on a vendor's screen, which must be answered. */
    readonly header?: ReactNode
    readonly children: ReactNode
}

/** The frame of a page that stands alone: the warning strip, always in view, over the routed body, one screen tall; no way into the tool. */
export const BareShell = (props: BareShellProps): ReactElement => (
    <WorkspaceShell
        viewport="fixed"
        primaryLabel={props.mainLabel}
        headerLandmark="slot"
        header={
            <>
                <SimulationStrip warning={props.warning} />
                {props.header}
            </>
        }
        primary={props.children}
    />
)
