import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { GlyphDrawing } from "@/modules/types"

/** A drawing, and what it says when nothing round it does. */
type GlyphSvgProps = { readonly drawing: GlyphDrawing; readonly label?: string | undefined }

/** One drawing in the points of the phone. */
export const GlyphSvg = (props: GlyphSvgProps): ReactElement => {
    const { drawing, label } = props
    const isDrawnByLine = drawing.stroke !== undefined
    return (
        <Fragment reason="external: the simulated vendor's app">
            <svg
                viewBox={`0 0 ${drawing.width} ${drawing.height}`}
                width={drawing.width}
                height={drawing.height}
                fill={isDrawnByLine ? "none" : "currentColor"}
                stroke={isDrawnByLine ? "currentColor" : "none"}
                strokeWidth={drawing.stroke}
                strokeLinecap="round"
                strokeLinejoin="round"
                focusable="false"
                {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
            >
                {drawing.shapes}
            </svg>
        </Fragment>
    )
}
