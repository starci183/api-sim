import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"

/** What the navy head says, and the way back where the screen has one. */
interface ExpediaBarProps {
    readonly title: string
    readonly sub?: string
    readonly backLabel?: string | undefined
    readonly back?: () => void
}

/** The navy head of a screen of the Expedia partner app; the status bar over it takes light ink. */
export const ExpediaBar = (props: ExpediaBarProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <header className="site-exp-desk__bar" data-status-bar="light">
            {props.back === undefined ? null : (
                <button type="button" aria-label={props.backLabel} onClick={props.back}>
                    <HotelGlyph name="back" />
                </button>
            )}
            <div>
                <b>{props.title}</b>
                {props.sub === undefined ? null : <span>{props.sub}</span>}
            </div>
        </header>
    </Fragment>
)
