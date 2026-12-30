import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The way back and what the page is about. */
interface TravelokaBarProps {
    readonly title: string
    readonly backLabel: string
    readonly icon: ReactElement
    readonly back: () => void
}

/** The blue head of an inner page of TERA; the status bar above it takes light ink. */
export const TravelokaBar = (props: TravelokaBarProps): ReactElement => (
    <Fragment reason="external: TERA">
        <header className="site-tera-desk__bar" data-status-bar="light">
            <button type="button" aria-label={props.backLabel} onClick={props.back}>
                {props.icon}
            </button>
            {props.title}
        </header>
    </Fragment>
)
