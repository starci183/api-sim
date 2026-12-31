import type { ReactNode } from "react"

/** A message of a chat, as far as grouping needs it: which side of the talk wrote it. */
export interface SidedMessage {
    /** The line of the day it begins; a run of messages ends before it. */
    readonly day?: string | null
    readonly side: string
    /** It reaches from side to side and stands in no run; left out where a chat has nothing of that kind. */
    readonly isWide?: boolean
}

/** What a phone shows round the app on it. */
export interface PhoneScreen {
    /** The name of the screen for a screen reader. */
    readonly label: string
    /** The clock of the status bar, already written as the reader's language writes it. */
    readonly clock: string
    /** How full the battery is, in percent. */
    readonly battery: number
}

/** A glyph in points of the phone: its box and what is drawn in it. With a `stroke` its lines are drawn that wide, without one its shapes are filled. */
export interface GlyphDrawing {
    readonly width: number
    readonly height: number
    readonly stroke?: number
    readonly shapes: ReactNode
}
