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

/** What stands on the line over a window skin. */
interface DeskShapeBarProps {
    readonly children: ReactNode
}

/**
 * The line over a window skin: the choice of window or phone at its start, and the button that enlarges the window, which
 * the stage keeps, drawn up onto the same line at its end.
 */
export const DeskShapeBar = (props: DeskShapeBarProps): ReactElement => (
    <Fragment reason="external: the line over the place of a simulated vendor's app">
        <div className="site-desk-bar">{props.children}</div>
    </Fragment>
)
