import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AGODA_ICONS } from "@/modules/config"
import { AGODA_OFF } from "./classNames"

/** A control of the app that api-sim has nothing for. */
interface AgodaOffProps {
    /** What the control looks like. */
    readonly kind: keyof typeof AGODA_OFF
    readonly icon: keyof typeof AGODA_ICONS
    /** What it says when pressed. */
    readonly notHere: string
    /** Its words. */
    readonly children: string
}

/** Stands greyed where the real app has it, and answers only when pressed. */
export const AgodaOff = (props: AgodaOffProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <details className="agoda-app__no" name="agoda-no">
            <summary className={AGODA_OFF[props.kind]}>
                <svg className="agoda-app__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={AGODA_ICONS[props.icon]} />
                </svg>
                {props.children}
            </summary>
            <output className="agoda-app__note">{props.notHere}</output>
        </details>
    </Fragment>
)
