import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PHONE_PICTURE, type PhonePictureShape } from "./classNames"

/** The address of a picture, its box in pixels, what it is, and where in the app it stands. */
type PhonePictureProps = {
    readonly src: string
    readonly width: number
    readonly height: number
    readonly label: string
    readonly shape: PhonePictureShape
    readonly isNew?: boolean
}

/** A picture inside a vendor's app, cut to fill its box. */
export const PhonePicture = (props: PhonePictureProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg
            className={PHONE_PICTURE[props.shape]}
            data-enter={props.isNew}
            viewBox={`0 0 ${props.width} ${props.height}`}
            width={props.width}
            height={props.height}
            role="img"
            aria-label={props.label}
        >
            <image href={props.src} width={props.width} height={props.height} preserveAspectRatio="xMidYMid slice" />
        </svg>
    </Fragment>
)
