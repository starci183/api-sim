import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PHONE_FACE } from "./classNames"

/** Two letters, the picture that stands over them when there is one, and whether a white ring stands round them. */
type PhoneFaceProps = {
    readonly initials: string
    readonly size: number
    readonly picture?: string | null | undefined
    readonly isRinged?: boolean
}

/** The round picture of an account inside a vendor's app: its picture, or its letters on a disc when it has none. The name beside it says who it is. */
export const PhoneFace = (props: PhoneFaceProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 24 24" width={props.size} height={props.size} aria-hidden="true" focusable="false">
            {props.isRinged === true ? <circle className={PHONE_FACE.ring} cx="12" cy="12" r="12" /> : null}
            <circle className={PHONE_FACE.disc} cx="12" cy="12" r={props.isRinged === true ? 10 : 12} />
            {typeof props.picture === "string" ? (
                <image
                    className={PHONE_FACE.picture}
                    href={props.picture}
                    width="24"
                    height="24"
                    preserveAspectRatio="xMidYMid slice"
                />
            ) : (
                <text className={PHONE_FACE.letters} x="12" y="15" textAnchor="middle">
                    {props.initials}
                </text>
            )}
        </svg>
    </Fragment>
)
