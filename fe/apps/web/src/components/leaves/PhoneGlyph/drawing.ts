import type { ReactNode } from "react"

/** A glyph in points of the phone: its box and what is drawn in it. With a `stroke` its lines are drawn that wide, without one its shapes are filled. */
export interface GlyphDrawing {
    readonly width: number
    readonly height: number
    readonly stroke?: number
    readonly shapes: ReactNode
}
