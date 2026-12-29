import type { ReactElement, ReactNode } from "react"
import { SimulationStrip } from "@/components/composites/SimulationStrip"
import { STRIP_CLASS_NAME } from "./classNames"

/** What an entry page hands its frame. */
type EntryShellProps = {
    /** The sentence of the strip that says this is not the vendors' page. */
    readonly warning: string
    readonly children: ReactNode
}

/** The warning strip over an entry page; the page's own `EntryFrame` is its main region, so none is drawn here. */
export const EntryShell = (props: EntryShellProps): ReactElement => (
    <>
        <div className={STRIP_CLASS_NAME}>
            <SimulationStrip warning={props.warning} />
        </div>
        {props.children}
    </>
)
