import { WorkspaceShell } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SimulationStrip } from "@/components/composites/SimulationStrip"
import { STRIP_CLASS_NAME } from "./classNames"

/** What the public page hands its frame. */
type PublicShellProps = {
    /** The sentence of the strip that says this is not the vendors' page; only the preview of the phones leaves it out. */
    readonly warning?: string
    /** The name of the page's main region. */
    readonly mainLabel: string
    readonly header: ReactNode
    readonly children: ReactNode
}

/**
 * The warning strip, always in view where there is one, over the header and the page, at least one screen tall. The header stands above the shell and
 * not in its slot, which would set the opening of the page one more step lower.
 */
export const PublicShell = (props: PublicShellProps): ReactElement => (
    <>
        {props.warning === undefined ? null : (
            <div className={STRIP_CLASS_NAME}>
                <SimulationStrip warning={props.warning} />
            </div>
        )}
        {props.header}
        <WorkspaceShell viewport="flow" primaryLabel={props.mainLabel} primary={props.children} />
    </>
)
