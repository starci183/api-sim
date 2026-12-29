import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { PHONE_STAGE } from "./classNames"

/** What a phone is scaled to. */
interface PhoneStageProps {
    /** `pane`: the width and the height the pane has left. `width`: the width alone, for a page that scrolls. */
    readonly fit: "pane" | "width"
    readonly children: ReactNode
}

/**
 * The place every vendor's phone stands in. A phone is always drawn at 390 by 780, and the whole of it is scaled down where there is
 * less room, never up, so nothing inside is laid out anew. The scale is counted by the style sheet: no script measures anything.
 */
export const PhoneStage = (props: PhoneStageProps): ReactElement => (
    <Fragment reason="external: the place of a simulated vendor's phone">
        <div className={PHONE_STAGE.root} data-fit={props.fit}>
            <div className={PHONE_STAGE.place}>
                <div className={PHONE_STAGE.phone}>{props.children}</div>
            </div>
        </div>
    </Fragment>
)
