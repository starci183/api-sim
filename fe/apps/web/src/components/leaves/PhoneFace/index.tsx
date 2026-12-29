import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PHONE_FACE } from "./classNames"

/** Two letters, and whether a white ring stands round them. */
type PhoneFaceProps = {
    readonly initials: string
    readonly size: number
    readonly isRinged?: boolean
    /** The address of the account's picture; without one the letters stand. */
    readonly picture?: string | undefined
}

/** The round picture of an account inside a vendor's app: letters on a disc, since a simulated account has no picture. The name beside it says who it is. */
export const PhoneFace = (props: PhoneFaceProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 24 24" width={props.size} height={props.size} aria-hidden="true" focusable="false">
            {props.isRinged === true ? <circle className={PHONE_FACE.ring} cx="12" cy="12" r="12" /> : null}
            <circle className={PHONE_FACE.disc} cx="12" cy="12" r={props.isRinged === true ? 10 : 12} />
            {props.picture === undefined ? (
                <text className={PHONE_FACE.letters} x="12" y="15" textAnchor="middle">
                    {props.initials}
                </text>
            ) : (
                <image
                    href={props.picture}
                    x="0"
                    y="0"
                    width="24"
                    height="24"
                    preserveAspectRatio="xMidYMid slice"
                    clipPath="circle(12px at 12px 12px)"
                />
            )}
        </svg>
    </Fragment>
)
