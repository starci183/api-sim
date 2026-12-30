import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskShape } from "@/modules/types"

/** The shape the stage takes, and what stands in it. */
interface DeskShapeBoxProps {
    readonly shape: DeskShape
    readonly children: ReactNode
}

/** Names the shape for the stage's style sheet, which sizes itself by it. */
export const DeskShapeBox = (props: DeskShapeBoxProps): ReactElement => (
    <Fragment reason="external: the place of a simulated vendor's app">
        <div className="site-desk-shape" data-shape={props.shape}>
            {props.children}
        </div>
    </Fragment>
)
