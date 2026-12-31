import type { ReactElement } from "react"

/** How large the mark stands: 24 beside the name of the tool. */
type AppMarkProps = {
    /** The id of the cut, one per mark on the page: the header holds the same mark, and a cut inside a hidden one cuts nothing. */
    readonly cutId: string
    /** The side of the square the mark stands in, in pixels; 24 when left out. */
    readonly size?: number
}

/** The three blues of the mark, six hex digits each, as .starcistacks/brand/logo.svg has them. */
const BLUES = { light: "7DA6FA", main: "2563EB", deep: "1E40AF" } as const

/** What the cut keeps and what it takes away, in the two values an SVG mask reads. */
const CUT = { keep: "FFFFFF", drop: "000000" } as const

/**
 * The api-sim mark: a filled block before an outlined one, the real thing and its stand-in. The name stands beside it, so a screen reader skips it.
 * @brand-mark
 */
export const AppMark = (props: AppMarkProps): ReactElement => {
    const { cutId } = props
    return (
        <svg
            viewBox="0 0 24 24"
            width={props.size ?? 24}
            height={props.size ?? 24}
            aria-hidden="true"
            focusable="false"
        >
            <mask id={cutId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                <path fill={`#${CUT.keep}`} d="M0 0h24v24H0z" />
                <path
                    fill={`#${CUT.drop}`}
                    stroke={`#${CUT.drop}`}
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    d="M8.2 7.6L14.78 11.4L14.78 19L8.2 22.8L1.62 19L1.62 11.4Z"
                />
            </mask>
            <path
                mask={`url(#${cutId})`}
                fill="none"
                stroke={`#${BLUES.light}`}
                strokeWidth="1.7"
                strokeLinejoin="round"
                d="M15.7 1.95L21.55 5.32L21.55 12.07L15.7 15.45L9.85 12.07L9.85 5.32ZM9.85 5.32L15.7 8.7L21.55 5.32M15.7 8.7L15.7 15.45"
            />
            <g strokeWidth=".5" strokeLinejoin="round">
                <path fill={`#${BLUES.light}`} stroke={`#${BLUES.light}`} d="M8.2 7.6L14.78 11.4L8.2 15.2L1.62 11.4Z" />
                <path fill={`#${BLUES.main}`} stroke={`#${BLUES.main}`} d="M1.62 11.4L8.2 15.2L8.2 22.8L1.62 19Z" />
                <path fill={`#${BLUES.deep}`} stroke={`#${BLUES.deep}`} d="M8.2 15.2L14.78 11.4L14.78 19L8.2 22.8Z" />
            </g>
        </svg>
    )
}
