import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What stands in the line. */
type StageBarProps = { readonly children: ReactNode }

/**
 * The line over a vendor's phone that holds the choice of side. The button that opens the phone over the whole window
 * moves up into this line, so the choice costs the phone no height of its own.
 */
export const StageBar = (props: StageBarProps): ReactElement => (
    <Fragment reason="external: the line over the place of a simulated vendor's phone">
        <div className="site-stage-bar">{props.children}</div>
    </Fragment>
)
