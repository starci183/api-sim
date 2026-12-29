import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { DESK_MOTION } from "./classNames"

/** How the screen comes in, and what it shows. */
interface DeskMotionProps {
    /** Left out for a screen that stands without moving. */
    readonly motion?: "push" | "sheet" | undefined
    /** True for a form or a dialog, which lies over the screen before it. */
    readonly isOver: boolean
    readonly children: ReactNode
}

/** One screen of a vendor's app; a phone app pushes it from the right or raises it as a sheet. */
export const DeskMotion = (props: DeskMotionProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={DESK_MOTION} data-motion={props.motion} data-over={props.isOver}>
            {props.children}
        </div>
    </Fragment>
)
