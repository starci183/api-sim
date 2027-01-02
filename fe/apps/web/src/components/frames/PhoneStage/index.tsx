import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { PHONE_STAGE } from "./classNames"

/** What a phone is scaled to, and what stands with it. */
interface PhoneStageProps {
    /**
     * `pane`: the width and the height the pane has left. `width`: the width alone, for a page that scrolls. `screen`: the
     * width, and no taller than the window leaves under a page's head, for a column of a page that scrolls.
     */
    readonly fit: "pane" | "width" | "screen"
    /** `window`: what stands there is a browser window, not a phone. */
    readonly frame?: "phone" | "window"
    /** `top`: the phone hangs from the heading over it instead of standing in the middle of the height. */
    readonly place?: "middle" | "top"
    /** A line of tabs stands over the phone as well, so it gets that much less of the window. */
    readonly hasTabs?: boolean
    /** The button at the phone that opens it over the whole window. */
    readonly tools?: ReactNode
    /** The stories to play, before the phone while it is over the whole window; never seen before that. */
    readonly stories?: ReactNode
    /** What stands after the phone while it is over the whole window; never seen before that. */
    readonly beside?: ReactNode
    readonly children: ReactNode
}

/**
 * The place every vendor's phone stands in. The screen of a phone is always laid out at 390 by 780, and the whole of it is scaled,
 * so nothing inside is laid out anew: down where there is less room, and up only while it is open over the whole window. The scale
 * is counted by the style sheet. Room for the case of the phone is kept round the screen, but not on a real phone.
 */
export const PhoneStage = (props: PhoneStageProps): ReactElement => (
    <Fragment reason="external: the place of a simulated vendor's phone">
        <div
            className={PHONE_STAGE.root}
            data-fit={props.fit}
            data-frame={props.frame}
            data-place={props.place}
            data-tabs={props.hasTabs === true ? "true" : undefined}
        >
            <div className={PHONE_STAGE.room}>
                <div className={PHONE_STAGE.place}>
                    <div className={PHONE_STAGE.phone}>{props.children}</div>
                </div>
            </div>
            {props.tools === undefined ? null : <div className={PHONE_STAGE.tools}>{props.tools}</div>}
            {props.stories === undefined ? null : <div className={PHONE_STAGE.stories}>{props.stories}</div>}
            {props.beside === undefined ? null : <div className={PHONE_STAGE.beside}>{props.beside}</div>}
        </div>
    </Fragment>
)
